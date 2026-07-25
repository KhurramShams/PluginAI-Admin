const getApiBaseUrl = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  const baseUrl = envUrl && envUrl.trim() !== '' ? envUrl.trim() : 'https://api.pluginai.space';
  return baseUrl.replace(/\/+$/, '');
};

export const API_BASE_URL: string = getApiBaseUrl();
