
/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                brand: {
                    DEFAULT: '#0F2F2A', // Deep Green
                    dark: '#0B2420',   // Hover
                },
                surface: {
                    DEFAULT: '#FAF7F2', // Main Background
                    dark: '#F4EFE7',   // For gradients
                },
                accent: {
                    DEFAULT: '#C8A96A', // Gold
                },
                text: {
                    main: '#0F2F2A',
                    secondary: '#5F6F6A',
                    muted: '#9AA6A1',
                },
                border: {
                    light: '#E3E8E5',
                    focus: '#0F2F2A',
                },
                white: '#FFFFFF',
            },
            backgroundImage: {
                'subtle-gradient': 'linear-gradient(135deg, #FAF7F2 0%, #F4EFE7 100%)',
            },
        }
    },
    plugins: [],
}
