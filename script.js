document.addEventListener("DOMContentLoaded", function () {

const upload = document.getElementById("imageUpload");
const preview = document.getElementById("imagePreview");
const info = document.getElementById("imageInfo");
const removeButton = document.getElementById("removeImage");

if (!upload || !preview) {
    console.error("Image upload elements not found.");
    return;
}

let imageURL = null;

function removeImage() {
    if (imageURL) {
        URL.revokeObjectURL(imageURL);
        imageURL = null;
    }

    upload.value = "";
    preview.removeAttribute("src");
    preview.style.display = "none";

    if (info) info.textContent = "";

    if (removeButton) {
        removeButton.style.display = "none";
    }
}

upload.addEventListener("change", function () {

    const file = upload.files[0];

    if (!file) return;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        alert("Please select a JPG, PNG or WEBP image.");
        removeImage();
        return;
    }

    if (imageURL) {
        URL.revokeObjectURL(imageURL);
    }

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

        if (removeButton) {
            removeButton.style.display = "inline-block";
        }
    };

    preview.onerror = function () {
        alert("Unable to display this image. Please try another image.");
        removeImage();
    };

    preview.src = imageURL;

});

if (removeButton) {
    removeButton.addEventListener("click", removeImage);
}

console.log("GABBRO TEXTECH image upload system initialized.");

});
