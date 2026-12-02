# SillyTavern-HiddenCounter
A counter for hidden messages in SillyTavern chats
# Hidden Messages Counter

A simple SillyTavern extension that shows how many messages are hidden in your current chat.

## Features

- Displays hidden messages count in the Extensions menu
- Shows format: "hidden / total messages"
- Updates when opened and on chat events while open, with a 3-second fallback for /hide and /unhide


## Installation

### Auto-install
1. Open SillyTavern
2. Click Extensions (cube icon)
3. Click "Install Extension"
4. Paste URL: `(https://github.com/KiskaSora/SillyTavern-HiddenCounter)`
5. Click OK

### Manual install
1. Download this repository
2. Extract to `SillyTavern/data/default-user/extensions/hidden-counter/`
3. Restart SillyTavern

## Usage

Open the Extensions menu to see the counter. It shows:
- The Hidden messages row uses the active SillyTavern theme. Its gradient fills the share of messages that are hidden.
- Format: X / Y (X hidden out of Y total)

Use `/hide` and `/unhide` commands to manage message visibility.

## License

KiskaSora
