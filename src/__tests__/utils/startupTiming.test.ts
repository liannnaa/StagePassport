describe('markStartup', () => {
  let logSpy: jest.SpyInstance;
  let markStartup: (label: string) => void;

  beforeEach(() => {
    jest.useFakeTimers({ now: 1000 });
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    jest.isolateModules(() => {
      markStartup = require('../../utils/startupTiming').markStartup;
    });
  });

  afterEach(() => {
    Object.assign(globalThis, { __DEV__: true });
    logSpy.mockRestore();
    jest.useRealTimers();
  });

  it('logs each label once with the time since startup', () => {
    jest.advanceTimersByTime(250);
    markStartup('auth ready');
    jest.advanceTimersByTime(100);
    markStartup('auth ready');
    markStartup('list shown');

    expect(logSpy.mock.calls).toEqual([
      ['[startup] auth ready: 250ms'],
      ['[startup] list shown: 350ms'],
    ]);
  });

  it('logs nothing outside development', () => {
    Object.assign(globalThis, { __DEV__: false });
    markStartup('auth ready');

    expect(logSpy).not.toHaveBeenCalled();
  });
});
