import { Module } from '@nestjs/common';
import { DojoService } from './dojo.service';

@Module({
  providers: [DojoService],
  exports: [DojoService],
})
export class DojoModule {}
