interface OnboardingStep {
  title: string;
  description: string;
  icon: string;
}

const steps: OnboardingStep[] = [
  {
    title: 'Choose',
    description: 'Browse our menu and pick your favorite Asian dishes',
    icon: '🍜',
  },
  {
    title: 'Add',
    description: 'Add items to your cart with just one click',
    icon: '🛒',
  },
  {
    title: 'Delivery',
    description: 'We deliver fresh food right to your doorstep',
    icon: '🚚',
  },
  {
    title: 'Enjoy',
    description: 'Savor authentic Asian flavors in the comfort of home',
    icon: '😋',
  },
];

export function OnboardingSteps() {
  return (
    <section className="py-16 px-4">
      <div className="max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">
          How It Works
        </h2>
        <div
          data-testid="onboarding-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {steps.map((step, index) => (
            <div
              key={step.title}
              data-testid="onboarding-card"
              className="bg-white rounded-[24px] shadow-md p-6 text-center hover:shadow-lg transition-shadow"
            >
              <div className="text-4xl mb-4">{step.icon}</div>
              <div className="text-sm font-medium text-primary mb-2">
                Step {index + 1}
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {step.title}
              </h3>
              <p className="text-gray-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
