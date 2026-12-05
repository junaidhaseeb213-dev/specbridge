import React, { useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  Heading,
  HelperMessage,
  Inline,
  Label,
  LoadingButton,
  Lozenge,
  SectionMessage,
  Stack,
  Text,
  TextArea,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';

// Fixed sample used by "Load Sample RFQ". Counts are computed by the resolver
// from whatever text is submitted. This string is 209 characters and 1 line.
const SAMPLE_RFQ_TEXT = 'Industrial pump required for continuous operation. Required flow rate: 120 m³/h. Operating pressure: 8 bar. Fluid temperature: 85°C. Suitable wetted materials to be proposed. Delivery required within 12 weeks.';

const App = () => {
  const context = useProductContext();
  const [rfqText, setRfqText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [analysis, setAnalysis] = useState(null);

  // `useProductContext()` is undefined on the first render, then becomes the
  // issue panel context. The open issue key lives at extension.issue.key.
  const contextIssueKey = readIssueKey(context?.extension?.issue?.key);
  const issueKeyLabel = !context
    ? 'Reading issue…'
    : (contextIssueKey || 'No issue context');

  // After a successful check, show the key the resolver returned. Before that,
  // show the key of the issue the panel is mounted on.
  const analyzedIssueKey = analysis ? readIssueKey(analysis.issueKey) : null;
  const cardIssueLabel = analysis
    ? (analyzedIssueKey || 'No issue context')
    : issueKeyLabel;

  const hasRfqText = rfqText.trim().length > 0;

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setErrorMessage('');

    try {
      // `invoke` calls the manifest function `resolver`, which exports
      // `analyzeRfq` from src/resolvers/index.js.
      const result = await invoke('analyzeRfq', {
        issueKey: contextIssueKey,
        rfqText,
      });
      setAnalysis(result);
    } catch (error) {
      // Drop a previous success so the card does not sit beside a new failure.
      setAnalysis(null);
      setErrorMessage(
        error instanceof Error && error.message
          ? error.message
          : 'Unable to analyze this RFQ.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <Stack space="space.200">
      <Stack space="space.050">
        <Inline space="space.100" alignBlock="center">
          <Heading as="h2" size="medium">RFQ Workbench</Heading>
          <Lozenge appearance={contextIssueKey ? 'inprogress' : 'default'}>
            {issueKeyLabel}
          </Lozenge>
        </Inline>
        <Text color="color.text.subtle">
          Industrial quotation intelligence · Jira issue context
        </Text>
      </Stack>

      <Stack space="space.100">
        <Heading as="h3" size="small">RFQ Intake</Heading>
        <Label labelFor="rfq-text">Customer RFQ</Label>
        <TextArea
          id="rfq-text"
          value={rfqText}
          minimumRows={6}
          onChange={(event) => {
            const nextValue = event.target?.value;
            setRfqText(typeof nextValue === 'string' ? nextValue : '');
          }}
        />
        <HelperMessage>
          Paste the customer request. This milestone checks the text and returns an empty analysis structure.
        </HelperMessage>
        <Inline space="space.100" alignBlock="center">
          <Button
            type="button"
            isDisabled={isAnalyzing}
            onClick={() => setRfqText(SAMPLE_RFQ_TEXT)}
          >
            Load Sample RFQ
          </Button>
          <LoadingButton
            appearance="primary"
            isLoading={isAnalyzing}
            isDisabled={!hasRfqText || isAnalyzing}
            onClick={handleAnalyze}
          >
            Analyze RFQ
          </LoadingButton>
        </Inline>
        {errorMessage ? (
          <SectionMessage appearance="error" title="Analysis failed">
            {errorMessage}
          </SectionMessage>
        ) : null}
      </Stack>

      <AnalysisCard
        issueLabel={cardIssueLabel}
        hasIssueKey={analysis ? Boolean(analyzedIssueKey) : Boolean(contextIssueKey)}
        analysis={analysis}
      />
    </Stack>
  );
};

/**
 * The output card is visible before and after Analyze. A successful prototype
 * still has four empty arrays, so each section keeps an empty-state sentence.
 */
const AnalysisCard = ({ issueLabel, hasIssueKey, analysis }) => {
  const hasResult = Boolean(analysis);

  return (
    <Box backgroundColor="color.background.neutral.subtle" padding="space.200">
      <Stack space="space.150">
        <Heading as="h3" size="small">Expected Analysis Output</Heading>
        <Inline space="space.100" alignBlock="center">
          <Text weight="semibold">Issue context</Text>
          <Lozenge appearance={hasIssueKey ? 'inprogress' : 'default'}>
            {issueLabel}
          </Lozenge>
        </Inline>
        <Inline space="space.100" alignBlock="center">
          <Text weight="semibold">Status</Text>
          <Lozenge appearance={hasResult ? 'success' : 'default'}>
            {hasResult ? analysis.summary.status : 'Not analyzed'}
          </Lozenge>
        </Inline>
        {hasResult ? (
          <Stack space="space.050">
            <Text>
              {`${analysis.summary.characterCount} characters · ${analysis.summary.lineCount} ${analysis.summary.lineCount === 1 ? 'line' : 'lines'}`}
            </Text>
            <Text color="color.text.subtle">{`Analyzed ${analysis.analyzedAt}`}</Text>
          </Stack>
        ) : null}
        <OutputSection
          title="Requirements extracted"
          message={hasResult
            ? 'No requirements extracted yet. This list will hold parameters, values, units, and source excerpts.'
            : 'Run Analyze RFQ to list parameters, values, units, and source excerpts.'}
        />
        <OutputSection
          title="Missing specifications"
          message={hasResult
            ? 'No missing specifications flagged yet.'
            : 'Run Analyze RFQ to list missing technical specifications.'}
        />
        <OutputSection
          title="Technical exceptions"
          message={hasResult
            ? 'No technical exceptions flagged yet.'
            : 'Run Analyze RFQ to list conflicting or unsupported specifications.'}
        />
        <OutputSection
          title="Review actions"
          message={hasResult
            ? 'No review actions proposed yet.'
            : 'Run Analyze RFQ to list candidate Jira engineering review tasks.'}
        />
      </Stack>
    </Box>
  );
};

const OutputSection = ({ title, message }) => (
  <Stack space="space.050">
    <Text weight="semibold">{title}</Text>
    <Text color="color.text.subtle">{message}</Text>
  </Stack>
);

function readIssueKey(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const issueKey = value.trim();
  return issueKey ? issueKey : null;
}

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
