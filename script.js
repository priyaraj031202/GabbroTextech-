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

// CROP TOOL ELEMENTS

const cropTool = document.getElementById("cropTool");
const applyCrop = document.getElementById("applyCrop");
const cancelCrop = document.getElementById("cancelCrop");

let cropMode = false;
let cropStart = null;
let cropEnd = null;
let cropSnapshot = null;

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

// ==================================
// IMAGE EDITING AND CROP FUNCTION
// ==================================

function getCanvasPosition(event) {
    const rect = editorCanvas.getBoundingClientRect();

    return {
        x: (event.clientX - rect.left) *
            (editorCanvas.width / rect.width),

        y: (event.clientY - rect.top) *
            (editorCanvas.height / rect.height)
    };
}

function drawOnCanvas(event) {

    if (!isDrawing || cropMode) return;

    const position = getCanvasPosition(event);

    const size = Number(brushSize.value) *
        (editorCanvas.width /
        editorCanvas.getBoundingClientRect().width);

    if (activeTool === "erase") {

        editorContext.globalCompositeOperation = "destination-out";

        editorContext.beginPath();
        editorContext.arc(
            position.x,
            position.y,
            size / 2,
            0,
            Math.PI * 2
        );

        editorContext.fill();

    } else {

        editorContext.globalCompositeOperation = "source-over";

        editorContext.save();

        editorContext.beginPath();
        editorContext.arc(
            position.x,
            position.y,
            size / 2,
            0,
            Math.PI * 2
        );

        editorContext.clip();

        editorContext.drawImage(
            originalEditorImage,
            0,
            0
        );

        editorContext.restore();
    }

    editorContext.globalCompositeOperation = "source-over";
}


// ==================================
// ERASE AND RESTORE
// ==================================

eraseTool.addEventListener("click", function () {

    cropMode = false;
    activeTool = "erase";

    applyCrop.disabled = true;
    cancelCrop.disabled = true;

    bgStatus.textContent = "Erase tool selected.";
});

restoreTool.addEventListener("click", function () {

    cropMode = false;
    activeTool = "restore";

    applyCrop.disabled = true;
    cancelCrop.disabled = true;

    bgStatus.textContent = "Restore tool selected.";
});


// ==================================
// CROP MODE
// ==================================

cropTool.addEventListener("click", function () {

    cropMode = true;
    isDrawing = false;

    cropStart = null;
    cropEnd = null;

    cropSnapshot = editorContext.getImageData(
        0,
        0,
        editorCanvas.width,
        editorCanvas.height
    );

    applyCrop.disabled = true;
    cancelCrop.disabled = false;

    bgStatus.textContent =
        "Drag your finger or mouse over the image to select the crop area.";
});


// ==================================
// POINTER EVENTS
// ==================================

editorCanvas.addEventListener("pointerdown", function (event) {

    event.preventDefault();

    editorCanvas.setPointerCapture(event.pointerId);

    if (cropMode) {

        cropStart = getCanvasPosition(event);
        cropEnd = cropStart;

        isDrawing = true;

        return;
    }

    isDrawing = true;

    drawOnCanvas(event);
});


editorCanvas.addEventListener("pointermove", function (event) {

    if (!isDrawing) return;

    if (cropMode) {

        cropEnd = getCanvasPosition(event);

        editorContext.putImageData(cropSnapshot, 0, 0);

        const width = cropEnd.x - cropStart.x;
        const height = cropEnd.y - cropStart.y;

        editorContext.save();

        editorContext.strokeStyle = "#D4A64A";
        editorContext.lineWidth = 3;
        editorContext.setLineDash([8, 5]);

        editorContext.strokeRect(
            cropStart.x,
            cropStart.y,
            width,
            height
        );

        editorContext.restore();

        return;
    }

    drawOnCanvas(event);
});


editorCanvas.addEventListener("pointerup", function (event) {

    if (cropMode && isDrawing) {

        cropEnd = getCanvasPosition(event);

        editorContext.putImageData(cropSnapshot, 0, 0);

        const width = Math.abs(cropEnd.x - cropStart.x);
        const height = Math.abs(cropEnd.y - cropStart.y);

        if (width > 5 && height > 5) {

            editorContext.save();

            editorContext.strokeStyle = "#D4A64A";
            editorContext.lineWidth = 3;
            editorContext.setLineDash([8, 5]);

            editorContext.strokeRect(
                Math.min(cropStart.x, cropEnd.x),
                Math.min(cropStart.y, cropEnd.y),
                width,
                height
            );

            editorContext.restore();

            applyCrop.disabled = false;

        } else {

            cropEnd = null;
            applyCrop.disabled = true;
        }
    }

    isDrawing = false;
});


editorCanvas.addEventListener("pointercancel", function () {

    isDrawing = false;
});
    // ==================================
// APPLY CROP - FIXED VERSION
// ==================================

applyCrop.addEventListener("click", function () {

    if (!cropStart || !cropEnd || !cropSnapshot) {
        alert("Please select an image area first.");
        return;
    }

    const left = Math.min(cropStart.x, cropEnd.x);
    const top = Math.min(cropStart.y, cropEnd.y);

    const width = Math.abs(cropEnd.x - cropStart.x);
    const height = Math.abs(cropEnd.y - cropStart.y);

    if (width < 5 || height < 5) {
        alert("Please select a larger area.");
        return;
    }

    const tempCanvas = document.createElement("canvas");

    tempCanvas.width = Math.round(width);
    tempCanvas.height = Math.round(height);

    const tempContext = tempCanvas.getContext("2d");

    tempContext.drawImage(
        editorCanvas,
        left,
        top,
        width,
        height,
        0,
        0,
        tempCanvas.width,
        tempCanvas.height
    );

    const croppedImage = new Image();

    croppedImage.onload = function () {

        editorCanvas.width = tempCanvas.width;
        editorCanvas.height = tempCanvas.height;

        editorContext = editorCanvas.getContext("2d");

        editorContext.clearRect(
            0,
            0,
            editorCanvas.width,
            editorCanvas.height
        );

        editorContext.drawImage(croppedImage, 0, 0);

        originalEditorImage = croppedImage;

        cropMode = false;
        isDrawing = false;

        cropStart = null;
        cropEnd = null;
        cropSnapshot = null;

        applyCrop.disabled = true;
        cancelCrop.disabled = true;

        bgStatus.textContent = "Image cropped successfully!";
    };

    croppedImage.src = tempCanvas.toDataURL("image/png");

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
// AI DESIGN INTELLIGENCE - SUBJECT + COLOUR ANALYSIS

const analyseButton = document.getElementById("analyseDesign");
const analysisResults = document.getElementById("analysisResults");
const mainSubject = document.getElementById("mainSubject");
const colourPalette = document.getElementById("colourPalette");
const designCharacteristics = document.getElementById("designCharacteristics");
const textileDirections = document.getElementById("textileDirections");

let mobileNetModel = null;

function loadScript(src) {
    return new Promise((resolve, reject) => {

        const script = document.createElement("script");
        script.src = src;

        script.onload = resolve;
        script.onerror = () => reject(
            new Error("Unable to load AI library.")
        );

        document.head.appendChild(script);
    });
}

if (analyseButton) {

    analyseButton.addEventListener("click", async function () {

        const file = upload.files[0];

        if (!file) {
            alert("Please upload an image first.");
            return;
        }

        analyseButton.disabled = true;
        analyseButton.textContent = "Loading AI Model...";

        const analysisURL = URL.createObjectURL(file);
        const image = new Image();

        try {

            await new Promise((resolve, reject) => {

                image.onload = resolve;
                image.onerror = reject;
                image.src = analysisURL;

            });

            // LOAD TENSORFLOW AND MOBILENET

            if (!window.tf) {

                await loadScript(
                    "https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js"
                );

            }

            if (!window.mobilenet) {

                await loadScript(
                    "https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js"
                );

            }

            // LOAD AI MODEL

            if (!mobileNetModel) {

                analyseButton.textContent =
                    "Downloading AI Model...";

                mobileNetModel = await mobilenet.load({
                    version: 2,
                    alpha: 0.5
                });

            }

            // RECOGNISE IMAGE SUBJECT

            analyseButton.textContent =
                "Recognising Image...";

            const predictions =
                await mobileNetModel.classify(image, 5);

            mainSubject.innerHTML = "";

            predictions.slice(0, 3).forEach((prediction, index) => {

                const item = document.createElement("p");

                item.textContent =
                    (index + 1) + ". " +
                    prediction.className +
                    " — " +
                    (prediction.probability * 100).toFixed(1) +
                    "% confidence";

                mainSubject.appendChild(item);

            });

            // COLOUR EXTRACTION

            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");

            canvas.width = 80;
            canvas.height = 80;

            context.drawImage(image, 0, 0, 80, 80);

            const pixels = context.getImageData(
                0, 0, 80, 80
            ).data;

            const colours = {};

            for (let i = 0; i < pixels.length; i += 16) {

                if (pixels[i + 3] < 128) continue;

                const r = Math.min(
                    255, Math.round(pixels[i] / 32) * 32
                );

                const g = Math.min(
                    255, Math.round(pixels[i + 1] / 32) * 32
                );

                const b = Math.min(
                    255, Math.round(pixels[i + 2] / 32) * 32
                );

                const hex = "#" +
                    [r, g, b].map(v =>
                        v.toString(16).padStart(2, "0")
                    ).join("");

                colours[hex] = (colours[hex] || 0) + 1;

            }

            const dominantColours = Object.entries(colours)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6);

            colourPalette.innerHTML = "";

            dominantColours.forEach(([colour]) => {

                const item = document.createElement("div");

                const swatch = document.createElement("div");
                swatch.className = "colour-swatch";
                swatch.style.backgroundColor = colour;

                const label = document.createElement("p");
                label.textContent = colour;

                item.appendChild(swatch);
                item.appendChild(label);

                colourPalette.appendChild(item);

            });

            // DESIGN CHARACTERISTICS

            designCharacteristics.textContent =
                "Image dimensions: " +
                image.naturalWidth + " × " +
                image.naturalHeight +
                " pixels. AI subject recognition and colour extraction completed.";

            // TEXTILE DIRECTIONS

            const subject =
                predictions[0].className.toLowerCase();

            textileDirections.textContent =
                "Create textile designs inspired by " +
                subject +
                ". Explore motif variations, decorative repeats, " +
                "coordinated colour palettes and contemporary fabric prints.";

            analysisResults.style.display = "block";

        } catch (error) {

            console.error("Design analysis error:", error);

            mainSubject.textContent =
                "AI recognition failed. Please try again.";

            alert(
                "AI analysis error: " +
                (error.message || String(error))
            );

        } finally {

            URL.revokeObjectURL(analysisURL);

            analyseButton.disabled = false;
            analyseButton.textContent = "Analyse My Design";

        }

    });

}
    console.log("GABBRO TEXTECH Studio initialized.");

});
