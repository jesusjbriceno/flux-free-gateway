declare module "bun" {
  export interface BunFile {
    text(): Promise<string>;
    json(): Promise<any>;
    arrayBuffer(): Promise<ArrayBuffer>;
  }
  export function file(path: string): BunFile;
  export function password(): {
    hash(password: string): Promise<string>;
    verify(password: string, hash: string): Promise<boolean>;
  };
}

interface ImportMeta {
  env: {
    [key: string]: string;
  };
}
