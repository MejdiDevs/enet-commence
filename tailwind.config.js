/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                background: '#050505',
                'deep-blue': '#03045E',
                'electric-blue': '#1CA7EC',
                'deep-purple': '#523DAA',
                'neon-cyan': '#4ADEDE',
                'sky-blue': '#7BD5F5',
                'soft-purple': '#9765E0',
                primary: '#4ADEDE',
                secondary: '#1CA7EC',
                accent: '#9765E0',
            },
            fontFamily: {
                sans: ['Syne', 'system-ui', 'sans-serif'],
                gluf: ['Gluf', 'sans-serif'],
                riosark: ['Riosark', 'sans-serif'],
                orbitron: ['Orbitron', 'sans-serif'],
            }
        },
    },
    plugins: [],
}
