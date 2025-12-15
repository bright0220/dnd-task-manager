import { IsOptional, IsString } from 'class-validator';

export class ReorderTaskDto {
  @IsString()
  @IsOptional()
  beforeId?: string;

  @IsString()
  @IsOptional()
  afterId?: string;
}

