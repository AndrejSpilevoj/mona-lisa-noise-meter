# The Listening Gallery

A silent classroom noise meter with two public-domain paintings: **Mona Lisa** and **The Creation of Adam**. Use **Painting** to switch. Mona Lisa’s free hand starts in the resting pose and rotates only above the selected noise threshold. The two sides of The Creation of Adam move apart as the room gets louder. Neither painting plays sound.

## Try it

- Open the [live gallery](https://andrejspilevoj.github.io/mona-lisa-noise-meter/) and use **Try without a mic** to test the gesture. Move the slider slowly above the threshold and lower it again.
- To use a real mic, use **Start microphone** and allow access. Keep the room quiet for the 10-second calibration. Select a built-in or USB input from the device menu. Short spikes are ignored; the room must stay loud for three seconds.
- The analyser measures relative loudness locally. There are no audio outputs, recordings, uploads, or transcripts. The numbers are not calibrated decibels. Confirm use with the teacher first.
- To run offline locally, serve this folder with `python3 -m http.server 8000` and open `http://localhost:8000`.

Paintings: [Mona Lisa, Leonardo da Vinci](https://commons.wikimedia.org/wiki/File:Mona_Lisa.jpg) and [The Creation of Adam, Michelangelo](https://commons.wikimedia.org/wiki/File:The_Creation_of_Adam.jpg), both public domain. The alternate gesture uses an original generative repaint and composited hand animation.
