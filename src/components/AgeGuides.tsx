import { Palette, Gamepad2, Rocket } from 'lucide-react';

interface AgeGuidesProps {
  onAgeSelect: (ageGroup: string) => void;
}

export default function AgeGuides({ onAgeSelect }: AgeGuidesProps) {
  const ageGroups = [
    {
      age: 'Ages 3-5',
      icon: Palette,
      description: 'Perfect toys for preschoolers developing motor skills and imagination.',
      buttonColor: 'bg-[#FF6B35] hover:bg-[#E85A2A]',
      borderColor: 'border-[#FF6B35]',
      value: '3-5-years'
    },
    {
      age: 'Ages 6-8',
      icon: Gamepad2,
      description: 'Engaging toys for school-age children exploring new interests.',
      buttonColor: 'bg-[#004E89] hover:bg-[#003D6B]',
      borderColor: 'border-[#004E89]',
      value: '6-8-years'
    },
    {
      age: 'Ages 9+',
      icon: Rocket,
      description: 'Advanced toys for older kids developing complex skills.',
      buttonColor: 'bg-[#FFD700] hover:bg-[#E8C200] text-[#001F3F]',
      borderColor: 'border-[#FFD700]',
      value: '9-11-years'
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-6 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-4 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-hide">
        {ageGroups.map((group) => {
          const Icon = group.icon;
          return (
            <div
              key={group.age}
              className={`snap-center shrink-0 w-[80%] sm:w-[45%] md:w-auto bg-white border-2 ${group.borderColor} p-6 sm:p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all hover:scale-105`}
            >
              <div className="mb-4">
                <Icon className="w-12 h-12 text-gray-700" strokeWidth={1.5} />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">{group.age}</h3>
              <p className="text-gray-600 mb-6">{group.description}</p>
              <button
                onClick={() => onAgeSelect(group.value)}
                className={`w-full ${group.buttonColor} text-white px-6 py-3 rounded-xl font-bold transition-all`}
              >
                View Guide
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
