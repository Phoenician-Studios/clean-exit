import axe from "axe-core";

/**
 * Runs the axe accessibility checks on what a component rendered and returns
 * the violations as short strings, so a failing test says what is wrong:
 *
 *   expect(await axeViolations(container)).toEqual([]);
 *
 * jsdom does no layout, so axe can't measure colour contrast here. Contrast is
 * checked in the browser by the end-to-end tests (CE-26).
 */
export async function axeViolations(container: Element): Promise<string[]> {
  const results = await axe.run(container, {
    rules: { "color-contrast": { enabled: false } },
  });
  return results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(" ")).join(", ")})`,
  );
}
