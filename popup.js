const ratingSelect = document.querySelector("#rating");
const status = document.querySelector("#status");

chrome.storage.local.get("rating", ({ rating }) => {
  if ([...ratingSelect.options].some(option => option.value === rating)) {
    ratingSelect.value = rating;
  }
});

document.querySelector("#save").addEventListener("click", async () => {
  const rating = ratingSelect.value;
  if (!rating) {
    status.textContent = "Choose a rating first.";
    return;
  }
  await chrome.storage.local.set({ rating });
  status.textContent = `${rating} saved on this device.`;
});
