# Modal Design Guidelines

This document provides guidelines for creating modals with a consistent look and feel across the application.

## Components

We have created several reusable components to ensure consistency:

1. `Modal.tsx` - Base modal component with standard layout
2. `FormInput.tsx` - Standardized input fields (text, email, select, textarea, etc.)
3. `FormButton.tsx` - Standardized buttons with loading states

## Usage Guidelines

### Modal Component

Use the `Modal` component as the base for all modal windows:

```jsx
<Modal
  isOpen={isOpen}
  onClose={onClose}
  title="Your Modal Title"
  footer={<YourFooterContent />}
>
  {/* Your modal content here */}
</Modal>
```

### Form Inputs

Use the `FormInput` component for all form fields:

```jsx
<FormInput
  label="Field Label"
  name="fieldName"
  value={value}
  onChange={handleChange}
  required={true}
  error={errors.fieldName}
/>
```

For select inputs:

```jsx
<FormInput
  label="Category"
  name="category"
  type="select"
  value={value}
  onChange={handleChange}
  options={[
    { value: "option1", label: "Option 1" },
    { value: "option2", label: "Option 2" }
  ]}
/>
```

### Buttons

Use the `FormButton` component for consistent button styling:

```jsx
<FormButton
  variant="primary" // primary, secondary, danger, success
  onClick={handleClick}
  isLoading={loading}
  fullWidth={false}
>
  Button Text
</FormButton>
```

## Design Guidelines

1. **Modal Size**: Use appropriate size based on content complexity:
   - `sm` - For simple confirmations or small forms
   - `md` - Default size, for most forms
   - `lg` - For complex forms with multiple sections
   - `xl` - For data-heavy forms or views

2. **Form Layout**:
   - Group related fields together
   - Use a single column layout for mobile
   - For desktop, consider using grid layouts for related pairs of fields

3. **Validation**:
   - Always validate forms before submission
   - Show validation errors inline with fields
   - Use consistent error message styling 

4. **Buttons**:
   - Primary action (submit/save) should be a primary variant 
   - Secondary actions (cancel/back) should be a secondary variant
   - Destructive actions should use the danger variant

5. **Loading States**:
   - Always show loading states on buttons during form submission
   - Disable form inputs during submission

## Example Implementation

See `ExampleClientFormModal.tsx` for a reference implementation of these guidelines.

## Migration Plan

1. Create a list of all modals in the application
2. Prioritize modals by usage frequency
3. Refactor one modal at a time, starting with the most used ones
4. Update tests for each refactored modal
5. Review and verify the refactored modals with the team 