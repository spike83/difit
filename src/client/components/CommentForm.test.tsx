import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CommentForm } from './CommentForm';

describe('CommentForm', () => {
  it('marks the cancel action independently from other form buttons', () => {
    const onCancel = vi.fn();
    const { container } = render(
      <CommentForm onSubmit={vi.fn()} onCancel={onCancel} selectedCode="const value = 1;" />,
    );

    const cancelButton = container.querySelector<HTMLButtonElement>('[data-comment-cancel="true"]');
    expect(cancelButton).toBe(screen.getByRole('button', { name: 'Cancel' }));

    fireEvent.click(cancelButton!);
    expect(onCancel).toHaveBeenCalledOnce();
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('uploads a pasted image and inserts it as markdown at the cursor', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ url: '/api/comment-images/0123456789abcdef.png' })),
      );
    vi.stubGlobal('fetch', fetchMock);
    render(<CommentForm onSubmit={vi.fn()} onCancel={vi.fn()} initialValue="see " />);
    const textarea = screen.getByRole('textbox');
    const image = new File([new Uint8Array([1, 2, 3])], 'image.png', { type: 'image/png' });

    fireEvent.paste(textarea, { clipboardData: { files: [image] } });

    await waitFor(() =>
      expect(textarea).toHaveValue('see ![image](/api/comment-images/0123456789abcdef.png)'),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/comment-images',
      expect.objectContaining({ method: 'POST', body: image }),
    );
    vi.unstubAllGlobals();
  });

  it('says so when the server cannot take the pasted image', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 404 })));
    render(<CommentForm onSubmit={vi.fn()} onCancel={vi.fn()} />);
    const image = new File([new Uint8Array([1])], 'image.png', { type: 'image/png' });

    fireEvent.paste(screen.getByRole('textbox'), { clipboardData: { files: [image] } });

    expect(await screen.findByText(/Image upload failed/)).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue('');
    vi.unstubAllGlobals();
  });
});
