import { EntityRepository } from '@mikro-orm/postgresql';
import { OnboardingTemplate } from '../entities/onboarding-template.entity';

export class OnboardingTemplateRepository extends EntityRepository<OnboardingTemplate> { }
