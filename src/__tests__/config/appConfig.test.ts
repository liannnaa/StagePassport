const PRODUCTION_PROJECT = 'stage-passport';
const DEVELOPMENT_PROJECT = 'some-development-project';

describe('app config Firebase guard', () => {
  const originalEnv = process.env;

  function loadExtra(env: Record<string, string>) {
    process.env = { ...originalEnv, ...env };

    let extra: any;
    jest.isolateModules(() => {
      extra = require('../../../app.config').default.expo.extra;
    });

    return extra;
  }

  beforeEach(() => {
    jest.doMock('dotenv/config', () => ({}));
    delete process.env.APP_ENV;
    delete process.env.FIREBASE_PROJECT_ID;
    delete process.env.ALLOW_PRODUCTION_FIREBASE;
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('blocks development from using the production project', () => {
    expect(() =>
      loadExtra({ FIREBASE_PROJECT_ID: PRODUCTION_PROJECT })
    ).toThrow('Only production builds can use the stage-passport Firebase project');
  });

  it('allows the production project in development with the override', () => {
    const extra = loadExtra({
      FIREBASE_PROJECT_ID: PRODUCTION_PROJECT,
      ALLOW_PRODUCTION_FIREBASE: '1',
    });

    expect(extra).toMatchObject({
      appEnv: 'development',
      firebaseProjectId: PRODUCTION_PROJECT,
    });
  });

  it('loads a development project in development', () => {
    const extra = loadExtra({ FIREBASE_PROJECT_ID: DEVELOPMENT_PROJECT });

    expect(extra).toMatchObject({
      appEnv: 'development',
      firebaseProjectId: DEVELOPMENT_PROJECT,
    });
  });

  it('loads the production project in production', () => {
    const extra = loadExtra({
      APP_ENV: 'production',
      FIREBASE_PROJECT_ID: PRODUCTION_PROJECT,
    });

    expect(extra).toMatchObject({
      appEnv: 'production',
      firebaseProjectId: PRODUCTION_PROJECT,
    });
  });

  it('blocks production from using another project, even with the override', () => {
    expect(() =>
      loadExtra({
        APP_ENV: 'production',
        FIREBASE_PROJECT_ID: DEVELOPMENT_PROJECT,
        ALLOW_PRODUCTION_FIREBASE: '1',
      })
    ).toThrow('Production builds must use the stage-passport Firebase project');
  });

  it.each(['development', 'production'])(
    'loads without a project in %s',
    (appEnv) => {
      expect(loadExtra({ APP_ENV: appEnv }).appEnv).toBe(appEnv);
    }
  );
});
