# User Guide

## Getting Started

### 1. Create Your First Project

1. Sign in at `/login`
2. Click **"New Project"**
3. Enter name and description
4. You're now the **Admin** of this project

### 2. Add Team Members

1. Open your project
2. Go to **Settings → Members**
3. Click **"Add Member"**
4. Enter email and assign role:
   - **Admin**: Full access, manage members
   - **Editor**: Create/edit datasets, prompts, models, runs
   - **Viewer**: Read-only access

## Datasets

### Creating a Dataset

1. In your project, click **"Datasets"** tab
2. Click **"New Dataset"**
3. Enter name and description

### Adding Versions

1. Open a dataset
2. Click **"New Version"**
3. Add items (or import CSV/JSON):
   - **Input**: The prompt sent to the model
   - **Expected Output**: Ground truth answer
   - **Rubric**: Evaluation criteria (optional)
   - **Tags**: Filtering/grouping (optional)

### Locking Versions

Once a version is used in evaluations, lock it to prevent changes:
1. Open version details
2. Click **"Lock Version"**

## Prompts

### Managing Prompts

1. Click **"Prompts"** tab
2. Create versioned prompt templates
3. Use `{{input}}` placeholder for dataset items

### Example
```markdown
You are a helpful assistant. Answer the question based on context.

Context: {{input.context}}
Question: {{input.question}}
Answer:
```

## Models

### Adding Model Configurations

1. Click **"Models"** tab
2. Click **"New Model"**
3. Fill in:
   - **Provider**: openai, anthropic, mock, custom
   - **Model**: gpt-4, claude-3, etc.
   - **Parameters**: temperature, max_tokens, etc.
   - **API Key**: Encrypted at rest (write-only in UI)

### Mock Provider
Use the **Mock Provider** for testing:
- Deterministic responses by seed
- Switchable "degraded" mode for demos

## Running Evaluations

### Creating a Run

1. Click **"Runs"** tab
2. Click **"New Run"**
3. Select:
   - Dataset version
   - Prompt version
   - Model config

### Executing

1. Open the run
2. Click **"Execute"** → starts async evaluation
3. Watch real-time progress via SSE
4. Results appear as items complete

### Run Statuses
- **PENDING**: Created, not started
- **RUNNING**: Currently executing
- **COMPLETED**: All items done
- **FAILED**: Errors occurred

## Comparisons

### Creating a Comparison

1. Click **"Comparisons"** tab
2. Click **"New Comparison"**
3. Select:
   - **Baseline Run**: Reference run
   - **Candidate Run**: New run to test
   - **Dataset Version**: Must match both runs
   - **Gate Policy**: Optional quality thresholds

### Understanding Results

The verdict is one of:
- **PASS**: No significant regressions
- **REGRESSION**: Statistically significant degradation
- **IMPROVEMENT**: Statistically significant improvement
- **INCONCLUSIVE**: Underpowered — need more samples

Each metric shows:
- Baseline vs candidate values
- Difference with 95% CI
- p-value (adjusted by Holm-Bonferroni)
- Practical significance flag

## Gates & Alerts

### Creating Gate Policies

1. Click **"Gates"** tab
2. Click **"New Gate"**
3. Define:
   - **Alpha**: Significance level (default 0.05)
   - **Target Power**: Statistical power (default 0.8)
   - **Metrics**: Per-metric thresholds

### Alerts

When a gate fails:
- Alert appears in **Alerts** tab
- Severity: INFO / WARNING / CRITICAL
- Click to acknowledge
- Webhook notifications (configured per gate)

## Trends

View metric trends over time:
1. Click **"Trends"** tab
2. Select metric
3. See timeline with EWMA smoothing

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+K` | Command palette |
| `Esc` | Close modal/dropdown |
| `Tab` | Next focusable element |
| `Shift+Tab` | Previous focusable element |
| `Enter` | Activate button/link |
| `Space` | Toggle checkbox |

## Accessibility

- WCAG AA compliant
- Full keyboard navigation
- Screen reader compatible
- High contrast mode support
- Reduced motion respected

## Demo Mode

Click **"Watch Live Demo"** on landing page to see:
1. Healthy baseline run
2. Silent degradation injection
3. Regression detection
4. Gate failure & alert

## Troubleshooting

### Run Stuck in RUNNING
- Check backend logs: `docker compose logs backend`
- Ensure provider API keys are valid
- Check SSE connection in browser DevTools

### Comparison Shows INCONCLUSIVE
- Increase dataset size
- Check power analysis for samples needed
- Verify both runs used identical dataset version

### Alert Not Firing
- Verify gate policy is enabled
- Check gate metrics match run metrics
- Ensure webhook URL passes SSRF guard

## Support

- **Documentation**: This guide + [DEV_SETUP.md](DEV_SETUP.md)
- **API Reference**: Swagger UI at `/swagger-ui.html`
- **Issues**: GitHub Issues