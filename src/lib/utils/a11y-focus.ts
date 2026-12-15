export function focusFirstInvalidField(root: ParentNode = document) {
  const target = root.querySelector<HTMLElement>("[aria-invalid='true']");
  target?.focus();
}
