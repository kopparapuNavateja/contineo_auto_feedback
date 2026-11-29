# Contineo Feedback Helper

A Chrome, Edge, and Brave extension for filling BMSCE Contineo lecturer feedback forms.

## What it does

- Lets you save one rating: **Excellent**, **Very Good**, **Good**, **Fair**, or **Poor**.
- Applies that rating to all 10 questions in a lecturer form.
- Can run on one open form or process all pending subjects sequentially in the same tab.
- Submits completed forms automatically. It stops if a form does not load or its questions cannot be matched safely.

**Before running:** the selected rating is submitted for every question and, in a batch, every pending subject. There is no review or undo step. Choose a rating that reflects your feedback.

## Requirements

- Chrome, Edge, or Brave on a desktop computer.
- An active sign-in to your BMSCE Contineo account and an open feedback round.

The extension does not collect or save your login password or CAPTCHA. Sign in and complete any CAPTCHA on Contineo yourself.

## Install from this repository

1. Download the repository as a ZIP using **Code → Download ZIP**, then extract it. You can also clone the repository with Git.
2. In Chrome, open `chrome://extensions`. In Edge, open `edge://extensions`. In Brave, open `brave://extensions`.
3. Turn on **Developer mode**.
4. Select **Load unpacked** and choose the extracted extension folder containing `manifest.json`.

This installs an unpacked extension. To receive updates, download the updated files and click **Reload** on the extension card, or load the updated folder.

## Use

1. Sign in to Contineo and open the feedback round.
2. Open the extension from the browser toolbar, select a rating, and click **Save rating**.
3. Open either a lecturer form or the pending lecturer list.
4. Click **Run for this subject** on a lecturer form, or **Run on all pending subjects** on the feedback dashboard or pending list.
5. Keep the Contineo tab open while the batch runs. The extension processes one subject at a time in that tab.

The batch stops rather than skipping a subject if the site returns to sign-in, a form does not load, the number of questions is not 10, or a selected answer cannot be matched. Sign in again if needed, then start a new run.

## Privacy

The selected rating and an in-progress batch queue are stored locally with browser extension storage. The extension reads the Contineo page to find pending forms and their answer controls. It does not store login credentials or send data to an extension-operated server. When you run it, your selected answers are submitted to Contineo.

See the [privacy policy](privacy-policy.md) for details.

Do not share passwords, CAPTCHA answers, session links, or screenshots containing student records in this repository.
