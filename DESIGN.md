---
name: Yege, the road to your score
status: approved direction, used on every screen
colors:
  danfo: "#FBB80F"      # sampled from photos of real Lagos danfos (#F0B000 to #F0C010)
  danfo-deep: "#D99400" # pressed edge, bus shadow side
  tar: "#17181A"        # road, text, departure board
  sky: "#A9DCF6"        # hero background: real danfo photos work because yellow sits on blue
  paper: "#FFFFFF"
  mist: "#F1F3F4"       # quiet panels
  slate: "#565B61"      # secondary text
  go: "#0B7A43"         # marks won, right answer
  stop: "#C8281E"       # wrong answer only
typography:
  display: Danfo (OFL, Afrotype). The wordmark and the bus only. Headlines are Onest 800, because a headline must be read in one second. Tested smaller: 17, 11 and 14 become impossible to tell apart.
  text: Onest (OFL) 400 to 800. Chosen because it covers Yorùbá, Igbo and Hausa letters.
radius: { control: 10px, panel: 14px }
---
# Overview
One idea: your score is a bus, topics are stops, each stop is worth marks. Every screen answers "where am I, and what is my next stop?"

# Do
- One yellow button per screen. Everything else is quieter.
- Show the product moving instead of describing it.
- Signs, boards and the bus carry meaning: stop = topic, number on bus = score, board = list of features.
- Tap targets 44px or more. Text contrast 4.5:1 or more.

# Do not
- Cream paper, serif headlines, hard offset shadows, tilted stamps, labels above headings, gradients.
- Danfo lettering for headlines or numbers.
- Red for decoration. Red means wrong.

# Motion
Bus moves 1.1s ease-in-out, wheels turn the real distance. With reduced motion it jumps to the stop.

# References
- Bus shape: high-roof Volkswagen LT danfo, from photographs.
- One main button and short copy: duolingo.com. Product shown near the top: brilliant.org.
