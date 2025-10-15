document.addEventListener("DOMContentLoaded", () => {
    const resultInput = document.getElementById("result");
    const buttons = document.querySelectorAll(".keys button");

    const display = (value) => {
        if (resultInput.value === "Error") {
            resultInput.value = "";
        }
        resultInput.value += value;
    };

    const clearScreen = () => {
        resultInput.value = "";
    };

    const calculate = () => {
        const expression = resultInput.value;
        try {
            const result = new Function('return ' + expression)();
            resultInput.value = result;
        } catch (e) {
            resultInput.value = "Error";
        }
    };

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            const buttonText = button.textContent;

            if (button.id === "clear") {
                clearScreen();
            } else if (button.id === "equal") {
                calculate();
            } else {
                display(buttonText);
            }
        });
    });
});
