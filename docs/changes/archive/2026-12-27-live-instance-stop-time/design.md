# Design

## Where the test stands

The test compares two values: the limit of the page, in `@docket/adapter-backend-api`, and the time to stop, in `docker/docker-compose.yml`. The other tests of the compose file are in `apps/api/test/contract/`, but the API may import only `core` and `config` (`api-boundaries/shared-imports`, also for its tests). An adapter may import only `core`, so the constant cannot move to `config` either.

The test therefore stands next to the constant, in the adapter. The product code changes by one `export`, as the story allows. The price is `yaml` as a development dependency of the adapter and one more input of its `test` task.

Not chosen: the number 60 written again in a test of the API. A longer limit of the page would not make that test fail.

## The exact value

The story asks for a test that the time is longer than the limit. The test expects exactly the limit plus 10 seconds, which is behaviour 1. It includes the weaker check and needs no parser for the durations of Compose.
