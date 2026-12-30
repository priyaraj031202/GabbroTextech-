document.addEventListener("DOMContentLoaded", function () {

    const upload = document.getElementById("imageUpload");
    const preview = document.getElementById("imagePreview");
    const info = document.getElementById("imageInfo");
    const removeButton = document.getElementById("removeImage");

    const bgButton = document.getElementById("removeBackground");
    const bgStatus = document.getElementById("bgStatus");
    const bgResult = document.getElementById("bgResult");
    const downloadButton = document.getElementById("downloadTransparent");

    if (!upload || !preview) {
        console.error("Image upload elements not found.");
        return;
    }

    let imageURL = null;
    let resultURL = null;
// MANUAL IMAGE EDITOR

const manualEditor = document.getElementById("manualEditor");
const editorCanvas = document.getElementById("editorCanvas");

console.log("Manual editor:", manualEditor);
console.log("Editor canvas:", editorCanvas);

const eraseTool = document.getElementById("eraseTool");
const restoreTool = document.getElementById("restoreTool");
const brushSize = document.getElementById("brushSize");
const resetEditor = document.getElementById("resetEditor");

let editorContext = editorCanvas.getContext("2d");
let originalEditorImage = null;
let activeTool = "erase";
let isDrawing = false;

function loadEditorImage(imageSource) {

    const image = new Image();

    image.onload = function () {

        editorCanvas.width = image.naturalWidth;
        editorCanvas.height = image.naturalHeight;

        originalEditorImage = image;

        editorContext.clearRect(
            0, 0,
            editorCanvas.width,
            editorCanvas.height
        );

        editorContext.drawImage(image, 0, 0);

        manualEditor.style.display = "block";
    };

    image.src = imageSource;
}

eraseTool.addEventListener("click", function () {
    activeTool = "erase";
});

restoreTool.addEventListener("click", function () {
    activeTool = "restore";
});

function drawOnCanvas(event) {

    if (!isDrawing) return;

    const rect = editorCanvas.getBoundingClientRect();

    const x = (event.clientX - rect.left) *
        (editorCanvas.width / rect.width);

    const y = (event.clientY - rect.top) *
        (editorCanvas.height / rect.height);

    const size = Number(brushSize.value) *
        (editorCanvas.width / rect.width);

    if (activeTool === "erase") {

        editorContext.globalCompositeOperation = "destination-out";

        editorContext.beginPath();
        editorContext.arc(x, y, size / 2, 0, Math.PI * 2);
        editorContext.fill();

    } else {

        editorContext.globalCompositeOperation = "source-over";

        editorContext.save();

        editorContext.beginPath();
        editorContext.arc(x, y, size / 2, 0, Math.PI * 2);
        editorContext.clip();

        editorContext.drawImage(
            originalEditorImage,
            0, 0
        );

        editorContext.restore();
    }
}

editorCanvas.addEventListener("pointerdown", function (event) {
    isDrawing = true;
    editorCanvas.setPointerCapture(event.pointerId);
    drawOnCanvas(event);
});

editorCanvas.addEventListener("pointermove", drawOnCanvas);

editorCanvas.addEventListener("pointerup", function () {
    isDrawing = false;
});

editorCanvas.addEventListener("pointercancel", function () {
    isDrawing = false;
});

resetEditor.addEventListener("click", function () {

    if (!originalEditorImage) return;

    editorContext.clearRect(
        0, 0,
        editorCanvas.width,
        editorCanvas.height
    );

    editorContext.drawImage(originalEditorImage, 0, 0);
});
    function removeImage() {

        if (imageURL) URL.revokeObjectURL(imageURL);
        if (resultURL) URL.revokeObjectURL(resultURL);

        imageURL = null;
        resultURL = null;

        upload.value = "";
        preview.removeAttribute("src");
        preview.style.display = "none";

        if (bgResult) bgResult.removeAttribute("src");
        if (info) info.textContent = "";
        if (bgStatus) bgStatus.textContent = "Upload an image to get started.";

        if (removeButton) removeButton.style.display = "none";
        if (bgButton) bgButton.disabled = true;
        if (downloadButton) downloadButton.disabled = true;
    }

    upload.addEventListener("change", function () {

        const file = upload.files[0];

        if (!file) return;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            alert("Please select a JPG, PNG or WEBP image.");
            removeImage();
            return;
        }

        if (imageURL) URL.revokeObjectURL(imageURL);
        if (resultURL) URL.revokeObjectURL(resultURL);

        resultURL = null;

        if (bgResult) bgResult.removeAttribute("src");
        if (downloadButton) downloadButton.disabled = true;

        imageURL = URL.createObjectURL(file);

        preview.onload = function () {

            preview.style.display = "block";

            if (info) {
                info.textContent =
                    "File: " + file.name +
                    " | Size: " + (file.size / 1024).toFixed(1) + " KB" +
                    " | Dimensions: " +
                    preview.naturalWidth + " × " +
                    preview.naturalHeight + " px";
            }

            if (removeButton) removeButton.style.display = "inline-block";
            if (bgButton) bgButton.disabled = false;

            if (bgStatus) bgStatus.textContent = "Image ready for background removal.";
        };

        preview.src = imageURL;
    });

    if (removeButton) {
        removeButton.addEventListener("click", removeImage);
    }

    // AI BACKGROUND REMOVAL

    if (bgButton) {

        bgButton.disabled = true;

        bgButton.addEventListener("click", async function () {

            const file = upload.files[0];

            if (!file) {
                alert("Please upload an image first.");
                return;
            }

            try {

                bgButton.disabled = true;

                if (downloadButton) downloadButton.disabled = true;

                bgStatus.textContent =
                    "Loading AI engine... First use may take some time.";

                const module = await import(
    "https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm"
);

const removeBackgroundAI =
    module.removeBackground || module.default;

if (typeof removeBackgroundAI !== "function") {
    throw new Error("AI engine failed to initialize.");
}

                bgStatus.textContent =
                    "AI is analysing your image. Please wait...";

                const resultBlob = await removeBackgroundAI(file, {
    model: "isnet_quint8",
    device: "cpu",
    debug: true,
    progress: (key, current, total) => {
        const percent = total
            ? Math.round(current / total * 100)
            : 0;

        bgStatus.textContent =
            "Loading AI model: " + percent + "%";
    }
});
                resultURL = URL.createObjectURL(resultBlob);

bgResult.src = resultURL;
bgResult.style.display = "block";

// Load transparent image into manual editor
loadEditorImage(resultURL);

bgStatus.textContent =
    "Background removed successfully! You can now edit your image.";

                if (downloadButton) downloadButton.disabled = false;

            } catch (error) {

    console.error("Background removal error:", error);

    bgStatus.textContent =
        "Error: " + (error.message || String(error));

    alert("AI Error: " + (error.message || String(error)));
            } finally {

                bgButton.disabled = false;

            }

        });
    }

    // DOWNLOAD EDITED TRANSPARENT PNG

if (downloadButton) {

    downloadButton.addEventListener("click", function () {

        if (!editorCanvas || !originalEditorImage) {
            alert("Please remove the background first.");
            return;
        }

        editorCanvas.toBlob(function (blob) {

            if (!blob) {
                alert("Unable to create PNG.");
                return;
            }

            const link = document.createElement("a");

            const url = URL.createObjectURL(blob);

            link.href = url;
            link.download = "gabbro-edited-design.png";

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(url);

        }, "image/png");

    });

}
