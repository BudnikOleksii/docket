import { UsersApiService } from '@docket/shared/generated/sdk.gen';

export const fetchProfile = () => UsersApiService.getProfile();
