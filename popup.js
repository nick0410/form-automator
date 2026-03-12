document.addEventListener("DOMContentLoaded", init);

const fieldLabelInput = document.getElementById("field-label");
const fieldValueInput = document.getElementById("field-value");
const addBtn = document.getElementById("add-btn");
const fillBtn = document.getElementById("fill-btn");
const scanBtn = document.getElementById("scan-btn");
const clearBtn = document.getElementById("clear-btn");
const fieldsList = document.getElementById("fields-list");
const statusBar = document.getElementById("status-bar");

addBtn.addEventListener("click", addField);
fillBtn.addEventListener("click", fillForm);
scanBtn.addEventListener("click", scanForm);
clearBtn.addEventListener("click", clearAll);

// Allow Enter key to add field
fieldValueInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addField();
});

// Default fields for the SAP Feedback Form — pre-loaded on first install
const DEFAULT_FIELDS = [
  { label: "Full Name", value: "" },
  { label: "Email", value: "nikhileshdubey039@gmail.com" },
  { label: "Mobile Number", value: "" },
  { label: "Roll No", value: "" },
  { label: "overall satisfaction", value: "Excellent" },
  { label: "Feedback about Session", value: "" }
];

function init() {
  chrome.storage.local.get(["formFields", "initialized"], (data) => {
    if (!data.initialized) {
      // First time — seed with default fields
      chrome.storage.local.set({ formFields: DEFAULT_FIELDS, initialized: true }, () => {
        renderFields(DEFAULT_FIELDS);
        showStatus("Default fields loaded! Fill in your details.", "success");
      });
    } else {
      renderFields(data.formFields || []);
    }
  });
}

function showStatus(msg, type) {
  statusBar.textContent = msg;
  statusBar.className = "status-bar " + type;
  setTimeout(() => { statusBar.className = "status-bar hidden"; }, 3000);
}

function loadFields() {
  chrome.storage.local.get("formFields", (data) => {
    const fields = data.formFields || [];
    renderFields(fields);
  });
}

function renderFields(fields) {
  if (fields.length === 0) {
    fieldsList.innerHTML = '<p class="empty-msg">No fields saved yet. Scan a form or add one below!</p>';
    return;
  }
  fieldsList.innerHTML = "";
  fields.forEach((f, i) => {
    const item = document.createElement("div");
    item.className = "field-item";
    const displayValue = f.value || "// not set -- click edit";
    const valueClass = f.value ? "field-value" : "field-value empty";

    // Type badge
    const typeClass = f.type ? `type-${f.type}` : "";
    const typeBadge = f.type ? `<span class="field-type ${typeClass}">${f.type}</span>` : "";

    // Options preview for checkbox/radio/dropdown
    const optionsPreview = (f.options && f.options.length > 0)
      ? `<div class="field-options" title="${escapeHtml(f.options.join(', '))}">${escapeHtml(f.options.join(' | '))}</div>`
      : "";

    item.innerHTML = `
      <div class="field-info">
        <div class="field-label" title="${escapeHtml(f.label)}">${escapeHtml(f.label)} ${typeBadge}</div>
        <div class="${valueClass}" title="${escapeHtml(f.value || '')}">${escapeHtml(displayValue)}</div>
        ${optionsPreview}
      </div>
      <div class="field-actions">
        <button class="field-edit" data-index="${i}" title="Edit">✎</button>
        <button class="field-delete" data-index="${i}" title="Delete">×</button>
      </div>
    `;
    fieldsList.appendChild(item);
  });

  // Attach edit handlers
  fieldsList.querySelectorAll(".field-edit").forEach((btn) => {
    btn.addEventListener("click", () => editField(parseInt(btn.dataset.index)));
  });

  // Attach delete handlers
  fieldsList.querySelectorAll(".field-delete").forEach((btn) => {
    btn.addEventListener("click", () => deleteField(parseInt(btn.dataset.index)));
  });
}

function addField() {
  const label = fieldLabelInput.value.trim();
  const value = fieldValueInput.value.trim();
  if (!label || !value) {
    showStatus("Please fill both fields!", "error");
    return;
  }
  chrome.storage.local.get("formFields", (data) => {
    const fields = data.formFields || [];
    fields.push({ label, value });
    chrome.storage.local.set({ formFields: fields }, () => {
      fieldLabelInput.value = "";
      fieldValueInput.value = "";
      fieldLabelInput.focus();
      renderFields(fields);
      showStatus("Field added!", "success");
    });
  });
}

function editField(index) {
  chrome.storage.local.get("formFields", (data) => {
    const fields = data.formFields || [];
    const field = fields[index];
    if (!field) return;
    const newValue = prompt(`Enter value for "${field.label}":`, field.value || "");
    if (newValue === null) return; // cancelled
    fields[index].value = newValue.trim();
    chrome.storage.local.set({ formFields: fields }, () => {
      renderFields(fields);
      showStatus("Field updated!", "success");
    });
  });
}

function deleteField(index) {
  chrome.storage.local.get("formFields", (data) => {
    const fields = data.formFields || [];
    fields.splice(index, 1);
    chrome.storage.local.set({ formFields: fields }, () => {
      renderFields(fields);
      showStatus("Field removed.", "success");
    });
  });
}

function clearAll() {
  if (!confirm("Clear all saved fields?")) return;
  chrome.storage.local.set({ formFields: [], initialized: false }, () => {
    renderFields([]);
    showStatus("All fields cleared.", "success");
  });
}

function scanForm() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab || !tab.url || !tab.url.includes("docs.google.com/forms")) {
      showStatus("Open a Google Form first!", "error");
      return;
    }
    showStatus("Scanning form...", "success");
    chrome.tabs.sendMessage(tab.id, { action: "scan" }, (response) => {
      if (chrome.runtime.lastError) {
        showStatus("Reload the Google Form page & try again.", "error");
        return;
      }
      if (response && response.success && response.fields.length > 0) {
        // Merge scanned fields with existing saved values
        chrome.storage.local.get("formFields", (data) => {
          const existing = data.formFields || [];
          const merged = response.fields.map((scanned) => {
            // Check if we already have a saved value for this question
            const match = existing.find((e) =>
              scanned.label.toLowerCase().includes(e.label.toLowerCase()) ||
              e.label.toLowerCase().includes(scanned.label.toLowerCase())
            );
            return {
              label: scanned.label,
              type: scanned.type,
              options: scanned.options || [],
              value: match ? match.value : ""
            };
          });
          chrome.storage.local.set({ formFields: merged, initialized: true }, () => {
            renderFields(merged);
            showStatus(`Found ${merged.length} fields! Fill values & hit Fill.`, "success");
          });
        });
      } else {
        showStatus(response?.message || "No questions found on this form.", "error");
      }
    });
  });
}

function fillForm() {
  chrome.storage.local.get("formFields", (data) => {
    const fields = data.formFields || [];
    if (fields.length === 0) {
      showStatus("No fields saved! Add some first.", "error");
      return;
    }
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab || !tab.url || !tab.url.includes("docs.google.com/forms")) {
        showStatus("Open a Google Form first!", "error");
        return;
      }
      chrome.tabs.sendMessage(tab.id, { action: "fill", fields }, (response) => {
        if (chrome.runtime.lastError) {
          showStatus("Reload the Google Form page & try again.", "error");
          return;
        }
        if (response && response.success) {
          showStatus(`Filled ${response.filled}/${fields.length} fields!`, "success");
        } else {
          showStatus(response?.message || "Something went wrong.", "error");
        }
      });
    });
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
