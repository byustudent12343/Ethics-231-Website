# Customizable Quiz

A lightweight, responsive personality-quiz template built with plain HTML, CSS, and JavaScript. No build step or dependencies are required, so you can host it on GitHub Pages or another static web host.

## Run it locally

The page fetches `quiz.txt`, so open it through a local web server rather than directly as a `file://` URL. For example, with Python installed:

```sh
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Customize the quiz

Edit [`quiz.txt`](./quiz.txt), which contains JSON despite its `.txt` extension. This keeps all quiz content in one place:

- `title`, `shortTitle`, `homeHeading`, and `intro` control the page title and welcome screen.
- `outcomes` defines the possible results. Give each a unique `id`, a display `name`, and a `description`.
- `questions` contains the question `text`, an `outcome` id, and a `reverse` boolean.
- `resultLabel` changes the label above the winning result; `estimatedMinutes` changes the welcome-screen estimate.

Each question contributes its 1–5 answer to its assigned outcome. A `reverse: true` question scores `6 - answer`, so disagreeing adds more points. Outcomes are ranked by score; a tie is broken by their order in the `outcomes` list. To make another quiz (such as a spirit-animal quiz), update the outcomes, questions, welcome copy, and descriptions—no JavaScript changes needed.

Keep at least two outcomes and one question. Every question's `outcome` must match an outcome `id`.
