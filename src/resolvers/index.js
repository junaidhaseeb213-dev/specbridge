import Resolver from '@forge/resolver';

const resolver = new Resolver();

/**
 * Milestone 1 prototype for the RFQ Workbench.
 *
 * The Jira issue panel calls this through `invoke('analyzeRfq', payload)`.
 * Forge passes that payload on `req.payload` and the panel's product context
 * on `req.context`. This function only checks that the customer text is
 * present and returns the object shape later milestones will fill.
 * It does not call Jira, store data, or send the text to an AI model.
 *
 * Later milestones will put objects in these arrays. They stay empty here:
 * - requirements: parameter, value, unit, and the source excerpt
 * - missingSpecs: a technical specification the RFQ left out
 * - technicalExceptions: a conflicting or unsupported specification
 * - reviewActions: a candidate Jira task for engineering review
 */
resolver.define('analyzeRfq', async (req) => {
  const submittedText = req.payload?.rfqText;
  const rfqText = typeof submittedText === 'string' ? submittedText.trim() : '';

  // A blank payload is a caller error. The panel also disables Analyze
  // until the field has text; this check is the backend guarantee.
  if (!rfqText) {
    throw new Error('Enter RFQ text before analyzing.');
  }

  // Prefer the key the panel sent. Fall back to the issue panel context
  // (`extension.issue.key`) when the payload has no key. A missing key is
  // valid for this prototype, so the response uses null rather than throwing.
  const issueKey = readIssueKey(req.payload?.issueKey)
    || readIssueKey(req.context?.extension?.issue?.key);

  return {
    issueKey,
    analyzedAt: new Date().toISOString(),
    summary: {
      characterCount: rfqText.length,
      lineCount: rfqText.split(/\r?\n/).length,
      status: 'Prototype structure ready',
    },
    requirements: [],
    missingSpecs: [],
    technicalExceptions: [],
    reviewActions: [],
  };
});

/**
 * Accept only a non-empty string. Forge context values are untyped, and the
 * panel may send null while `useProductContext()` is still loading.
 */
function readIssueKey(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const issueKey = value.trim();
  return issueKey ? issueKey : null;
}

export const handler = resolver.getDefinitions();
