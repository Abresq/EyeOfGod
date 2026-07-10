declare module 'topojson-client' {
  export function feature(topology: any, object: any): any;
}

declare module 'world-atlas/land-110m.json' {
  const data: any;
  export default data;
}
