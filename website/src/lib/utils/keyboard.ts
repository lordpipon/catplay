import type { IChartApi } from 'lightweight-charts';

const ownControl = (event: Event) =>
	(event.target as Element).closest('a[href], button, input, label') !== null;

/**
 * Click handler for a card or row that holds a link of its own: the whole
 * surface works for the mouse, while the link serves the keyboard and
 * screen readers without navigating twice.
 */
export function onSurface(action: () => void) {
	return (event: MouseEvent) => {
		if (!ownControl(event)) action();
	};
}

/** Enter or Space on a focused table row does what a click on it does. */
export function onRowKey(action: () => void) {
	return (event: KeyboardEvent) => {
		if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		action();
	};
}

/** Arrow keys pan a price chart, + and - zoom it, Home fits all of it, End returns to now. */
export function handleChartKey(event: KeyboardEvent, chart: IChartApi | null | undefined) {
	const scale = chart?.timeScale();
	const range = scale?.getVisibleLogicalRange();
	if (!scale || !range) return;
	const span = range.to - range.from;
	const shift = (by: number) =>
		scale.setVisibleLogicalRange({ from: range.from + by, to: range.to + by });
	const zoom = (by: number) =>
		scale.setVisibleLogicalRange({ from: range.from + by, to: range.to - by });

	if (event.key === 'ArrowLeft') shift(-span / 10);
	else if (event.key === 'ArrowRight') shift(span / 10);
	else if (event.key === '+' || event.key === '=' || event.key === 'ArrowUp') zoom(span / 10);
	else if (event.key === '-' || event.key === 'ArrowDown') zoom(-span / 10);
	else if (event.key === 'Home') scale.fitContent();
	else if (event.key === 'End') scale.scrollToRealTime();
	else return;
	event.preventDefault();
}
