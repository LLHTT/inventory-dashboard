// Vite gives a file's text for a `?raw` import.
declare module '*.csv?raw' {
  const text: string;
  export default text;
}
