import { describe, expect, it, vi } from 'vitest';
import { submitThen } from './enhance.ts';

type SubmitCallback = (input: {
	result: { type: 'success' | 'failure' };
	update: (options: { reset: boolean }) => Promise<void>;
}) => Promise<void>;

const prepare = (onSuccess?: () => void) =>
	submitThen(onSuccess)({} as never) as unknown as SubmitCallback;

describe('submitThen', () => {
	it('keeps form values and calls onSuccess after a successful submit', async () => {
		const order: string[] = [];
		const update = vi.fn(async () => {
			order.push('update');
		});
		const onSuccess = vi.fn(() => {
			order.push('success');
		});
		const handle = prepare(onSuccess);

		await handle({
			result: { type: 'success' },
			update
		});

		expect(update).toHaveBeenCalledWith({ reset: false });
		expect(onSuccess).toHaveBeenCalledOnce();
		expect(order).toEqual(['update', 'success']);
	});

	it('does not call onSuccess on a failed submit', async () => {
		const update = vi.fn(async () => {});
		const onSuccess = vi.fn();
		const handle = prepare(onSuccess);

		await handle({
			result: { type: 'failure' },
			update
		});

		expect(update).toHaveBeenCalledWith({ reset: false });
		expect(onSuccess).not.toHaveBeenCalled();
	});

	it('works without an onSuccess callback', async () => {
		const update = vi.fn(async () => {});
		const handle = prepare();

		await expect(
			handle({
				result: { type: 'success' },
				update
			})
		).resolves.toBeUndefined();
		expect(update).toHaveBeenCalledOnce();
	});
});
