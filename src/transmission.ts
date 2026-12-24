// Nissan N16, manual RS5F50A, Europe YD22DDT, MT-131.
export const ratios = [3.4, 1.955, 1.206, 0.829, 0.641]
export const finalDrive = 3.823
export function wheelSpeed(engineRpm: number, gear: number) {
  return engineRpm / (ratios[gear - 1] * finalDrive)
}
