import { Module } from '@nestjs/common';
import { AccountsService } from './accounts.service.js';
import { CollegesService } from './colleges.service.js';

@Module({
  providers: [AccountsService, CollegesService],
  exports: [AccountsService, CollegesService],
})
export class AccountsModule {}