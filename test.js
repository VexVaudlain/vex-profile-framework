(function () {
    function initialise() {
        const target = document.getElementById("vex-js-test");
        if (!target) return;

        target.textContent =
            "SUCCESS! THE NOODLE HAS ESCAPED THE CHARACTER LIMIT.";
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialise);
    } else {
        initialise();
    }
})();
