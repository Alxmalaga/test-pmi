import { api } from "../api.js";
import { el, toast } from "../ui.js";

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, "Image library"));
  main.appendChild(
    el("p", { class: "cms-note" }, "Drop files to upload. Images larger than 1920px are auto-resized; a .webp sibling is emitted.")
  );

  const drop = el("div", { class: "cms-drop" }, "Drop images here, or click to choose");
  const fileInput = el("input", { type: "file", multiple: "multiple", accept: "image/*", style: "display:none" });
  drop.appendChild(fileInput);
  drop.onclick = () => fileInput.click();
  drop.ondragover = (e) => { e.preventDefault(); drop.classList.add("is-over"); };
  drop.ondragleave = () => drop.classList.remove("is-over");
  drop.ondrop = (e) => {
    e.preventDefault();
    drop.classList.remove("is-over");
    handle(e.dataTransfer.files);
  };
  fileInput.onchange = () => handle(fileInput.files);
  main.appendChild(drop);

  const grid = el("div", { class: "cms-image-grid" });
  main.appendChild(grid);

  await refresh();

  async function refresh() {
    const { items } = await api.listImages();
    grid.innerHTML = "";
    for (const img of items) {
      grid.appendChild(
        el("div", { class: "cms-image-tile" }, [
          el("img", { src: img.url, alt: "" }),
          el("div", { class: "cms-image-tile-name" }, img.url.split("/").pop()),
        ])
      );
    }
  }

  async function handle(files) {
    for (const f of files) {
      try {
        const { url } = await api.uploadImage(f, "web");
        toast("Uploaded " + url);
      } catch (err) {
        toast("Upload failed: " + err.message, { error: true });
      }
    }
    await refresh();
  }
}
