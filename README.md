# companion-module-allstage-allstage

Bitfocus Companion module for AllStage (Stream Deck and other surfaces), sending OSC to AllStage's existing OSC input.

## AllStage setup
1. In AllStage open Settings > Protocols > OSC and click "Set up for Bitfocus Companion...".
2. Enter the address of the computer running Companion (127.0.0.1 if it is the same computer) and the module's "State feedback port" (default 9100), then click Set Up.

That one step turns on the OSC input (UDP 8000 by default), every remote-command switch the module uses, and Send State. To do it by hand: enable OSC, switch on the commands under Remote Commands, and under State Feedback switch Send State on and set State Host and State Port.

## Commands (all existing AllStage OSC)
`/play` `/stop` `/pause` `/playstop` `/rewind` `/previous` `/next`, `/locate <seconds>`, `/song/select <n>` (1-based) or `<title>`, plus any cue-trigger address you assign in AllStage (action "Send cue trigger address").

## Not available
Also: `/hazards/kill`, `/lighting/blackout <0|1>`, `/lighting/grandmaster <0-1>`, `/lighting/look <name|n>`, `/master/volume <dB>`, `/playlist/select <n|name>`. Each has its own switch in AllStage Settings > Protocols > OSC > Remote Commands.

## State feedback (feedbacks and variables)
"Set up for Bitfocus Companion..." (above) switches Send State on and sets State Host and State Port (Settings > Protocols > OSC > State Feedback). Gives feedbacks Playing and Hazards armed, and variables item_name, item_index, playing, time, time_s, remaining, remaining_s, hazards_armed. Changes are sent as they happen (time about 4 times a second) and everything is repeated every 5 seconds.

## Build and load
Needs Node 26. `npm install && npm test` (builds to `dist/`, runs the OSC encoder/decoder and state tests).
To load: `npm run package` produces a `.tgz`, import it in Companion (Modules > Import module package); or place this folder in Companion's developer modules folder and run `npm run build`.
