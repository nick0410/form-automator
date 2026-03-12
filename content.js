// Content script — runs on Google Forms pages
// Listens for fill commands from the popup

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "fill") {
    const result = fillGoogleForm(msg.fields);
    sendResponse(result);
  } else if (msg.action === "scan") {
    const result = scanGoogleForm();
    sendResponse(result);
  }
  return true;
});

// Scan the form and detect all questions with their types
function scanGoogleForm() {
  try {
    const questionBlocks = document.querySelectorAll('[role="listitem"]');
    const detected = [];

    for (const block of questionBlocks) {
      const titleEl = block.querySelector('[role="heading"]') || block.querySelector(".M7eMe");
      if (!titleEl) continue;
      const label = titleEl.textContent.trim();
      if (!label) continue;

      let type = "unknown";
      let options = [];

      // Detect: short text input
      const textInput = block.querySelector('input[type="text"], input[type="number"], input[type="email"], input[type="tel"]');
      if (textInput) {
        type = "text";
      }

      // Detect: long answer (textarea)
      const textarea = block.querySelector("textarea");
      if (textarea) {
        type = "textarea";
      }

      // Detect: dropdown
      const dropdown = block.querySelector('[role="listbox"]');
      if (dropdown) {
        type = "dropdown";
        const opts = dropdown.querySelectorAll('[role="option"]');
        opts.forEach(o => {
          const t = o.textContent.trim();
          if (t && t.toLowerCase() !== "choose") options.push(t);
        });
      }

      // Detect: checkboxes
      const checkboxes = block.querySelectorAll('[role="checkbox"]');
      if (checkboxes.length > 0) {
        type = "checkbox";
        checkboxes.forEach(cb => {
          const l = cb.getAttribute("aria-label") || cb.textContent || "";
          if (l.trim()) options.push(l.trim());
        });
      }

      // Detect: radio buttons
      const radios = block.querySelectorAll('[role="radio"]');
      if (radios.length > 0) {
        // Check if it's a linear scale (all labels are numbers)
        const radioLabels = [];
        radios.forEach(r => {
          const l = (r.getAttribute("aria-label") || r.textContent || "").trim();
          if (l) radioLabels.push(l);
        });
        const allNumeric = radioLabels.every(l => /^\d+$/.test(l));
        type = allNumeric ? "scale" : "radio";
        options = radioLabels;
      }

      detected.push({ label, type, options });
    }

    return { success: true, fields: detected };
  } catch (err) {
    return { success: false, message: "Scan error: " + err.message };
  }
}

function fillGoogleForm(fields) {
  try {
    const questionBlocks = document.querySelectorAll('[role="listitem"]');
    let filled = 0;

    // Map common rating words to numeric values for star-rating questions
    const ratingMap = {
      "poor": "1", "fair": "2", "average": "3", "good": "4", "excellent": "5"
    };

    for (const field of fields) {
      if (!field.value) continue; // skip empty fields
      const searchLabel = field.label.toLowerCase().trim();

      for (const block of questionBlocks) {
        // Get the question title text
        const titleEl =
          block.querySelector('[role="heading"]') ||
          block.querySelector(".M7eMe");
        if (!titleEl) continue;

        const titleText = titleEl.textContent.toLowerCase().trim();

        // Check if this question matches the saved field label (partial match)
        if (!titleText.includes(searchLabel) && !searchLabel.includes(titleText)) {
          continue;
        }

        // Keep original value for text matching (checkboxes, dropdowns)
        let fillValue = field.value.trim();
        // Also compute a numeric version for linear scale radio buttons
        const lowerVal = fillValue.toLowerCase();
        const numericValue = ratingMap[lowerVal] || fillValue;

        // Try to fill: short text input
        const textInput = block.querySelector('input[type="text"], input[type="number"], input[type="email"], input[type="tel"]');
        if (textInput) {
          setNativeValue(textInput, fillValue);
          textInput.dispatchEvent(new Event("input", { bubbles: true }));
          textInput.dispatchEvent(new Event("change", { bubbles: true }));
          filled++;
          break;
        }

        // Try to fill: long answer (textarea)
        const textarea = block.querySelector("textarea");
        if (textarea) {
          setNativeValue(textarea, fillValue);
          textarea.dispatchEvent(new Event("input", { bubbles: true }));
          textarea.dispatchEvent(new Event("change", { bubbles: true }));
          filled++;
          break;
        }

        // Try to fill: dropdown
        const dropdown = block.querySelector('[role="listbox"]');
        if (dropdown) {
          dropdown.click();
          setTimeout(() => {
            const options = document.querySelectorAll('[role="option"]');
            for (const opt of options) {
              if (opt.textContent.toLowerCase().trim().includes(fillValue.toLowerCase())) {
                opt.click();
                filled++;
                break;
              }
            }
          }, 300);
          break;
        }

        // Try to fill: checkboxes FIRST (check before radios — handles star-rating checkboxes like "⭐⭐⭐⭐⭐ - Excellent")
        const checkboxes = block.querySelectorAll('[role="checkbox"]');
        if (checkboxes.length > 0) {
          const valuesToCheck = fillValue.split(",").map((v) => v.trim().toLowerCase());
          for (const cb of checkboxes) {
            const cbLabel = cb.getAttribute("aria-label") || cb.textContent || "";
            if (valuesToCheck.some((v) => cbLabel.toLowerCase().trim().includes(v))) {
              cb.click();
            }
          }
          filled++;
          break;
        }

        // Try to fill: radio buttons / linear scale — uses numericValue for scale (1-5) matching
        const scaleRadios = block.querySelectorAll('[role="radio"]');
        if (scaleRadios.length > 0) {
          for (const radio of scaleRadios) {
            const radioLabel = (radio.getAttribute("aria-label") || radio.textContent || "").trim().toLowerCase();
            if (radioLabel === numericValue.toLowerCase() || radioLabel.includes(fillValue.toLowerCase()) || fillValue.toLowerCase().includes(radioLabel)) {
              radio.click();
              filled++;
              break;
            }
          }
          break;
        }
      }
    }

    return { success: true, filled };
  } catch (err) {
    return { success: false, message: "Error: " + err.message };
  }
}

// React-friendly way to set input values (bypasses React's synthetic event system)
function setNativeValue(element, value) {
  const valueSetter = Object.getOwnPropertyDescriptor(
    Object.getPrototypeOf(element),
    "value"
  )?.set;
  if (valueSetter) {
    valueSetter.call(element, value);
  } else {
    element.value = value;
  }
}
