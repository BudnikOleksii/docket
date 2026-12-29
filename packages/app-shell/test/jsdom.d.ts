/** The part of jsdom that the tests use: the library has no types of its own. */
declare module 'jsdom' {
  export class VirtualConsole {
    on(event: 'jsdomError', listener: (error: Error) => void): this;
  }

  export interface JsdomOptions {
    url: string;
    runScripts?: 'dangerously';
    virtualConsole?: VirtualConsole;
    beforeParse?: (window: Window) => void;
  }

  export class JSDOM {
    readonly window: Window;

    constructor(html: string, options: JsdomOptions);
  }
}
