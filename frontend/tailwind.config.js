/** @type {import('tailwindcss').Config} */
module.exports = {
    content: [
        "./src/**/*.{js,jsx,ts,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'chess-dark': '#2c2b29',
                'chess-darker': '#262421',
                'chess-panel': '#3a3836',
                'chess-green': '#7fa650',
            }
        },
    },
    plugins: [],
}
