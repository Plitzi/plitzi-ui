import { act, render, screen } from '@testing-library/react';
import { toast } from 'react-toastify/unstyled';
import { afterEach, describe, expect, it, vi } from 'vitest';

import ToastProvider from './ToastProvider';
import useToast from './useToast';

import type { ToastContextValue } from './ToastContext';

const withToasts = () => {
  const handle: { addToast?: ToastContextValue['addToast'] } = {};
  const Capture = () => {
    handle.addToast = useToast().addToast;

    return null;
  };
  render(
    <ToastProvider containerId="toasts">
      <Capture />
    </ToastProvider>
  );

  return (...args: Parameters<ToastContextValue['addToast']>) => {
    act(() => {
      handle.addToast?.(...args);
    });
  };
};

/** Toastify mounts a toast on its next frame. */
const settle = async () => {
  await act(async () => {
    await new Promise(resolve => setTimeout(resolve, 50));
  });
};

describe('ToastProvider', () => {
  // A page in a background tab runs no animation, so no toast closes there: a refusal said on every refetch was a
  // column of the same toast when the person came back.
  it('shows a message once while it is on screen, however many times it is said', async () => {
    const addToast = withToasts();
    addToast('Authentication required', { appeareance: 'error' });
    addToast('Authentication required', { appeareance: 'error' });
    addToast('Authentication required', { appeareance: 'error' });
    await settle();

    expect(screen.getAllByText('Authentication required')).toHaveLength(1);
  });

  it('shows different messages, and the same text in another appearance, each', async () => {
    const addToast = withToasts();
    addToast('Saved', { appeareance: 'success' });
    addToast('Saved', { appeareance: 'warning' });
    addToast('Deleted', { appeareance: 'success' });
    await settle();

    expect(screen.getAllByText('Saved')).toHaveLength(2);
    expect(screen.getAllByText('Deleted')).toHaveLength(1);
  });

  it('knows an element by the id it is given', async () => {
    const addToast = withToasts();
    addToast(<span>Quota reached</span>, { id: 'quota' });
    addToast(<span>Quota reached</span>, { id: 'quota' });
    addToast(<span>Quota reached</span>);
    await settle();

    expect(screen.getAllByText('Quota reached')).toHaveLength(2);
  });
});

/** The page out of sight, or back, as a browser says it. */
const seen = (visible: boolean) => {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => (visible ? 'visible' : 'hidden')
  });
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
};

// A hidden page runs no animation and a toast closes when its progress bar's does: every toast said while nobody
// looked — collaborators joining, a renewal — waited, and the tab came back full of them.
describe('ToastProvider while the page is out of sight', () => {
  afterEach(() => {
    seen(true);
    vi.useRealTimers();
  });

  it('draws a toast said while away on return, for what is left of its time — none whose time passed', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const addToast = withToasts();
    seen(false);
    addToast('Ana joined', { autoDismissTimeout: 5000 });
    vi.setSystemTime(Date.now() + 3000);
    addToast('Bea joined', { autoDismissTimeout: 5000 });
    await settle();
    expect(screen.queryByText('Ana joined')).toBeNull();
    expect(screen.queryByText('Bea joined')).toBeNull();

    vi.setSystemTime(Date.now() + 3000);
    seen(true);
    await settle();

    expect(screen.queryByText('Ana joined')).toBeNull();
    expect(screen.getByText('Bea joined')).toBeTruthy();
  });

  it('says a message said again while away once', async () => {
    const addToast = withToasts();
    seen(false);
    addToast('Saved', { appeareance: 'success' });
    addToast('Saved', { appeareance: 'success' });
    seen(true);
    await settle();

    expect(screen.getAllByText('Saved')).toHaveLength(1);
  });

  it('closes on return a toast whose time ran out while away', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const addToast = withToasts();
    addToast('Published', { autoDismissTimeout: 5000 });
    await settle();
    expect(screen.getByText('Published')).toBeTruthy();

    // Taken off by its exit animation, which jsdom never ends: what is asked is that it close.
    const dismiss = vi.spyOn(toast, 'dismiss');
    seen(false);
    seen(true);
    expect(dismiss).not.toHaveBeenCalled();

    seen(false);
    vi.setSystemTime(Date.now() + 60_000);
    seen(true);
    expect(dismiss).toHaveBeenCalledWith({ id: 'default:Published', containerId: 'toasts' });
  });

  it('draws at once one that does not close by itself, and keeps it', async () => {
    const addToast = withToasts();
    seen(false);
    addToast('Authentication required', { appeareance: 'error', autoDismiss: false });
    await settle();

    expect(screen.getByText('Authentication required')).toBeTruthy();
  });
});
