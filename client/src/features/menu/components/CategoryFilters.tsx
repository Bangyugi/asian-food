import { Tab, TabGroup, TabList } from '@headlessui/react';
import { Fragment } from 'react';
import { type Category } from '../types';

interface CategoryFiltersProps {
  selectedCategory: Category | 'ALL';
  onSelectCategory: (category: Category | 'ALL') => void;
}

const categories: (Category | 'ALL')[] = ['ALL', 'NOODLES', 'RICE', 'APPETIZERS', 'SOUPS', 'DESSERTS', 'DRINKS'];

export function CategoryFilters({ selectedCategory, onSelectCategory }: CategoryFiltersProps) {
  const selectedIndex = categories.indexOf(selectedCategory);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-0 mb-8">
      <TabGroup 
        selectedIndex={selectedIndex} 
        onChange={(index) => onSelectCategory(categories[index])}
      >
        <TabList className="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide justify-start md:justify-center">
          {categories.map((category) => (
            <Tab as={Fragment} key={category}>
              {({ selected }) => (
                <button
                  className={`
                    px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-200 outline-none whitespace-nowrap
                    ${selected 
                      ? 'bg-primary text-white shadow-md transform scale-105' 
                      : 'bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900 border border-gray-100'
                    }
                  `}
                >
                  {category}
                </button>
              )}
            </Tab>
          ))}
        </TabList>
      </TabGroup>
    </div>
  );
}