export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#F8FAFC',
        ink: '#0F172A',
        mute: '#64748B',
        line: '#E2E8F0',
        lime: '#C6F550',
        ember: '#FF7043',
        volt: '#438DFF',
        alert: '#F04444'
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', 'Manrope', 'sans-serif']
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem'
      },
      boxShadow: {
        'glow-lime': '0 0 35px -5px rgba(198, 245, 80, 0.4)',
        'glow-volt': '0 0 35px -5px rgba(67, 141, 255, 0.3)',
        'card': '0 4px 20px -2px rgba(15, 23, 42, 0.05), 0 2px 6px -1px rgba(15, 23, 42, 0.02)',
        'card-hover': '0 12px 32px -4px rgba(15, 23, 42, 0.08), 0 4px 12px -2px rgba(15, 23, 42, 0.03)'
      }
    }
  },
  plugins: []
}
