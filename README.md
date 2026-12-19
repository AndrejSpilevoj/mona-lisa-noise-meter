# The Listening Gallery

A silent classroom noise meter featuring **Mona Lisa**. Her free hand is already resting in the opening pose and rotates only above the selected noise threshold. At maximum noise the page displays **Shhh…** without sound.

## Try it

- **Present full screen** shows only the framed painting. It reuses the active microphone, or requests access and starts calibration. Press Escape or click/tap the painting to return to the controls. Click **Stop microphone** when done.

- Open the [live gallery](https://andrejspilevoj.github.io/mona-lisa-noise-meter/) and use **Try without a mic** to test the gesture. Move the slider slowly above the threshold and lower it again.
- To use a real mic, use **Start microphone** and allow access. Keep the room quiet for the 10-second calibration. Select a built-in or USB input from the device menu. Short spikes are ignored; the room must stay loud for three seconds.
- The analyser measures relative loudness locally. There are no audio outputs, recordings, uploads, or transcripts. The numbers are not calibrated decibels. Confirm use with the teacher first.
- To run offline locally, serve this folder with `python3 -m http.server 8000` and open `http://localhost:8000`.

Artwork: [Mona Lisa, Leonardo da Vinci](https://commons.wikimedia.org/wiki/File:Mona_Lisa.jpg), public domain. The gesture uses a painted alternate arm as part of the animation.
