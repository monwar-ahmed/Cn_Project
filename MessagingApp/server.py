import asyncio         
import json             
import datetime         
import websockets      

HOST = "localhost"
PORT = 8765

connected_clients = {}


def current_time():
    """Return a nicely formatted time string, e.g. '10:31 AM'."""
    return datetime.datetime.now().strftime("%I:%M %p")


async def broadcast(message_dict, exclude=None):
    if not connected_clients:
        return

    text_message = json.dumps(message_dict)

    tasks = []
    for client in connected_clients:
        if client is exclude:
            continue
        tasks.append(safe_send(client, text_message))

    if tasks:
        await asyncio.gather(*tasks)


async def safe_send(client, text_message):
    try:
        await client.send(text_message)
    except websockets.ConnectionClosed:
        pass


async def handle_client(websocket):
    nickname = None

    try:
        first_message = await websocket.recv()
        data = json.loads(first_message)

        if data.get("type") != "join":
            await websocket.close()
            return

        nickname = data.get("nickname", "Anonymous").strip() or "Anonymous"

        connected_clients[websocket] = nickname

        print(f"[JOIN] {nickname} connected. Total users: {len(connected_clients)}")

        await broadcast({
            "type": "system",
            "text": f"{nickname} joined the chat.",
            "time": current_time(),
            "online_count": len(connected_clients),
        })

        async for raw_message in websocket:
            data = json.loads(raw_message)

            if data.get("type") == "message":
                text = data.get("text", "").strip()
                if not text:
                    continue  

                print(f"[MESSAGE] {nickname}: {text}")

                await broadcast({
                    "type": "message",
                    "nickname": nickname,
                    "text": text,
                    "time": current_time(),
                }, exclude=websocket)

    except websockets.ConnectionClosed:
        pass

    finally:
        if websocket in connected_clients:
            del connected_clients[websocket]

        if nickname:
            print(f"[LEAVE] {nickname} disconnected. Total users: {len(connected_clients)}")
            await broadcast({
                "type": "system",
                "text": f"{nickname} left the chat.",
                "time": current_time(),
                "online_count": len(connected_clients),
            })


async def main():
    """Starts the WebSocket server and keeps it running forever."""
    print("=" * 50)
    print("  NetworkChat Server")
    print(f"  Listening on ws://{HOST}:{PORT}")
    print("  Press CTRL+C to stop the server")
    print("=" * 50)

    async with websockets.serve(handle_client, HOST, PORT):
        await asyncio.Future()  


if __name__ == "__main__":
    asyncio.run(main())
