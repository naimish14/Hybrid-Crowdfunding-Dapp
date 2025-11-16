import { Amplify, type ResourcesConfig } from 'aws-amplify';

const config: ResourcesConfig = {
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID!,
      userPoolClientId: import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID!,
      signUpVerificationMethod: 'code', 
      loginWith: { username: false, email: true, phone: false },
    },
  },
};

Amplify.configure(config);
export default config;
