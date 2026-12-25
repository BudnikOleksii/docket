interface MapWithLimitOptions<Input, Output> {
  inputList: readonly Input[];
  limit: number;
  convert: (input: Input) => Promise<Output>;
}

/**
 * Runs at most `limit` conversions at a time. After a failure it starts no other one, waits for
 * the running ones and throws the first failure.
 */
export const mapWithLimit = async <Input, Output>({
  inputList,
  limit,
  convert,
}: MapWithLimitOptions<Input, Output>): Promise<Output[]> => {
  const iterator = inputList.values();
  const outputList: Output[] = [];
  const failureList: unknown[] = [];

  const runNext = async (): Promise<void> => {
    const { value, done } = iterator.next();

    if (done === true || failureList.length > 0) {
      return;
    }

    try {
      outputList.push(await convert(value));
    } catch (error) {
      failureList.push(error);
    }

    await runNext();
  };

  await Promise.all(Array.from({ length: limit }, runNext));

  if (failureList.length > 0) {
    throw failureList[0];
  }

  return outputList;
};
