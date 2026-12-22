import type {Config} from 'tailwindcss';
export default {content:['./src/**/*.{ts,tsx}'],theme:{extend:{colors:{primary:'#006067',surface:'#f7fafa',ink:'#181c1d'},fontFamily:{heading:['Plus Jakarta Sans','sans-serif'],body:['Manrope','sans-serif']}}},plugins:[],corePlugins:{preflight:false}} satisfies Config;
