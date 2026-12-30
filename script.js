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

                bgStatus.textContent =
                    "Background removed successfully!";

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

    // DOWNLOAD TRANSPARENT PNG

    if (downloadButton) {

        downloadButton.addEventListener("click", function () {

            if (!resultURL) return;

            const link = document.createElement("a");

            link.href = resultURL;
            link.download = "gabbro-transparent-image.png";

            document.body.appendChild(link);
            link.click();
            link.remove();

        });

    }

    console.log("GABBRO TEXTECH Studio initialized.");

});
