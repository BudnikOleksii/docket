const WEB_PROTOCOL_SET = new Set(['http:', 'https:']);

/** The absolute form of an `http` or `https` address, and nothing for any other one. */
export const getWebAddress = (address: string): string | undefined => {
  if (!URL.canParse(address)) {
    return undefined;
  }

  const { protocol, href } = new URL(address);

  return WEB_PROTOCOL_SET.has(protocol) ? href : undefined;
};
