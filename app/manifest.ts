import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Vynthra',
    short_name: 'Vynthra',
    display: 'standalone',
    start_url: '/',
    background_color: '#05060A',
    theme_color: '#05060A',
    icons: [{ src: '/images/vynthra_logo.png', sizes: '500x500', type: 'image/png' }],
  };
}
