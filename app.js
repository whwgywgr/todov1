const listForm = document.querySelector("#list-form");
const listTitleInput = document.querySelector("#list-title");
const listColorInput = document.querySelector("#list-color");
const lists = document.querySelector("#lists");
const listTemplate = document.querySelector("#list-template");
const subTemplate = document.querySelector("#sub-template");
const collapseAllButton = document.querySelector("#collapse-all");
const expandAllButton = document.querySelector("#expand-all");
const todayLabel = document.querySelector("#today-label");

const palette = ["Coral", "Moss", "Ink", "Citrus", "Clay", "Ocean", "Slate"];

const state = {
  lists: [],
};

const save = () => {
  localStorage.setItem("layered-lists", JSON.stringify(state.lists));
};

const load = () => {
  const stored = localStorage.getItem("layered-lists");
  if (!stored) return;
  try {
    state.lists = JSON.parse(stored);
  } catch (error) {
    state.lists = [];
  }
};

const formatMeta = (list) => {
  const total = list.subItems.length;
  const done = list.subItems.filter((item) => item.done).length;
  if (total === 0) return "No sub-items yet.";
  return `${done} of ${total} sub-items complete`;
};

const updateToday = () => {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat(undefined, { weekday: "long" });
  todayLabel.textContent = formatter.format(now);
};

const buildSubItem = (listId, subItem) => {
  const subNode = subTemplate.content.firstElementChild.cloneNode(true);
  const checkbox = subNode.querySelector("input");
  const text = subNode.querySelector(".sub-text");
  const removeButton = subNode.querySelector(".remove");

  text.textContent = subItem.text;
  checkbox.checked = subItem.done;

  if (subItem.done) {
    subNode.classList.add("completed");
  }

  checkbox.addEventListener("change", () => {
    subItem.done = checkbox.checked;
    subNode.classList.toggle("completed", subItem.done);
    render();
  });

  removeButton.addEventListener("click", () => {
    const list = state.lists.find((item) => item.id === listId);
    list.subItems = list.subItems.filter((item) => item.id !== subItem.id);
    render();
  });

  return subNode;
};

const render = () => {
  lists.innerHTML = "";

  state.lists.forEach((list) => {
    const node = listTemplate.content.firstElementChild.cloneNode(true);
    const tag = node.querySelector(".list-tag");
    const title = node.querySelector(".list-title");
    const meta = node.querySelector(".list-meta");
    const toggleButton = node.querySelector(".toggle");
    const deleteButton = node.querySelector(".delete");
    const subForm = node.querySelector(".sub-form");
    const subInput = node.querySelector(".sub-input");
    const subList = node.querySelector(".sub-list");

    tag.textContent = list.color || palette[list.id % palette.length];
    title.textContent = list.title;
    meta.textContent = formatMeta(list);

    if (list.collapsed) {
      subForm.classList.add("hidden");
      subList.classList.add("hidden");
      toggleButton.textContent = "Expand";
    }

    toggleButton.addEventListener("click", () => {
      list.collapsed = !list.collapsed;
      render();
    });

    deleteButton.addEventListener("click", () => {
      state.lists = state.lists.filter((item) => item.id !== list.id);
      render();
    });

    subForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = subInput.value.trim();
      if (!value) return;
      list.subItems.push({
        id: Date.now() + Math.random(),
        text: value,
        done: false,
      });
      subInput.value = "";
      render();
    });

    list.subItems.forEach((subItem) => {
      subList.appendChild(buildSubItem(list.id, subItem));
    });

    lists.appendChild(node);
  });

  save();
};

listForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = listTitleInput.value.trim();
  if (!title) return;

  state.lists.unshift({
    id: Date.now(),
    title,
    color: listColorInput.value.trim(),
    collapsed: false,
    subItems: [],
  });

  listTitleInput.value = "";
  listColorInput.value = "";
  render();
});

collapseAllButton.addEventListener("click", () => {
  state.lists.forEach((list) => {
    list.collapsed = true;
  });
  render();
});

expandAllButton.addEventListener("click", () => {
  state.lists.forEach((list) => {
    list.collapsed = false;
  });
  render();
});

const init = () => {
  load();
  updateToday();
  render();
};

init();
