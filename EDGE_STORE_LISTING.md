# Microsoft Edge Add-ons listing draft

## Name

Contineo Feedback Helper

## Short description

Apply and automatically submit one selected rating across Contineo feedback questions.

## Full description

Contineo Feedback Helper fills BMSCE Contineo lecturer feedback forms using a rating you choose. Save Excellent, Very Good, Good, Fair, or Poor, then run it for one open subject or for all pending subjects in the current tab.

For each complete form, the extension applies your selected rating to all 10 questions and submits the form automatically. A batch processes subjects sequentially in one tab. The extension stops if a lecturer form fails to load, the page returns to sign-in, or the questions or rating options cannot be matched safely.

The extension does not collect your Contineo password or CAPTCHA answer. You must sign in to Contineo yourself and complete any CAPTCHA. The selected rating and current batch queue are stored locally in your browser. When you run the extension, the selected answers are submitted to Contineo.

**Please read before using:** there is no per-question review or undo step. The same selected rating is used for every question and every pending subject in a batch. Run it only when that rating accurately represents your feedback. This is an independent extension and is not affiliated with or endorsed by B.M.S. College of Engineering or Contineo.

## Single-purpose description

Fill BMSCE Contineo lecturer feedback forms with a rating selected by the user, for one open subject or all pending subjects.

## Permission justification

- `storage`: Saves the user's selected rating, batch queue, and run status locally.
- Contineo host access: Reads feedback pages to find pending lecturer forms and their rating controls, then submits completed forms to Contineo when the user clicks Run.

## Certification notes

This extension requires an active student account on BMSCE Contineo and may require a CAPTCHA. Publisher credentials cannot be provided because they would expose private student records. Reviewers should not click Run on a production feedback account: it submits official feedback. The code only operates on the Contineo feedback pages listed in the manifest. It stores the selected rating and batch queue locally, does not store the user's password or CAPTCHA answer, and has no developer-operated data server.
