// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface AutomationCompatibleInterface {
    function checkUpkeep(bytes calldata checkData) external returns (bool upkeepNeeded, bytes memory performData);
    function performUpkeep(bytes calldata performData) external;
}

contract InvestmentPool is AutomationCompatibleInterface {
    struct Pool {
        uint256 id;
        address creator;
        uint256 target;
        uint256 deadline;
        uint256 TotalInvested;
        bool isClosed;
    }

    uint256 public PoolCount;
    mapping(uint256 => Pool) public pools;
    mapping(uint256 => mapping(address => uint256)) public investments;
    mapping(uint256 => address[]) public poolInvestors;
    mapping(uint256 => bool) public refundProcessed;

 
    mapping(address => bool) public hasActivePool;

    event PoolCreated(uint256 id, address creator, uint256 target, uint256 deadline);
    event Invested(uint256 poolId, address investor, uint256 amount);
    event FundsClaimed(uint256 poolId, address creator, uint256 amount);
    event Refunded(uint256 poolId, address investor, uint256 amount);



    function createPool(uint256 _goal, uint256 _durationinseconds) external {
    require(_goal > 0, "Goal must be greater than 0");
    require(_durationinseconds > 0, "Duration must be greater than 0");
    
    if (hasActivePool[msg.sender]) {
        for (uint256 i = 1; i <= PoolCount; i++) {
            Pool storage oldPool = pools[i];
            
            if (oldPool.creator == msg.sender && !oldPool.isClosed) {
                if (block.timestamp > oldPool.deadline && oldPool.TotalInvested < oldPool.target) {
                    oldPool.isClosed = true;
                    hasActivePool[msg.sender] = false;
                    
                    if (oldPool.TotalInvested > 0 && !refundProcessed[i]) {
                        processRefunds(i);
                    }
                    break;
                }
                else {
                    require(false, "You already have an active pool");
                }
            }
        }
    }

    PoolCount++;
    pools[PoolCount] = Pool({
        id: PoolCount,
        creator: msg.sender,
        target: _goal,
        deadline: block.timestamp + _durationinseconds,
        TotalInvested: 0,
        isClosed: false
    });

    hasActivePool[msg.sender] = true;

    emit PoolCreated(PoolCount, msg.sender, _goal, block.timestamp + _durationinseconds);
}

    function invest(uint256 _poolId) external payable {
        Pool storage pool = pools[_poolId];

        require(pool.id != 0, "Pool does not exist"); 
        require(block.timestamp < pool.deadline, "Pool has expired");
        require(!pool.isClosed, "Pool is already closed");
        require(msg.value > 0, "Must send ETH to invest");
        require(msg.sender != pool.creator, "Creator cannot invest in own pool");
        require(pool.TotalInvested + msg.value <= pool.target, "Would exceed target");

        if (investments[_poolId][msg.sender] == 0) {
            poolInvestors[_poolId].push(msg.sender);
        }

        investments[_poolId][msg.sender] += msg.value;
        pool.TotalInvested += msg.value;

        emit Invested(_poolId, msg.sender, msg.value);
    }

    function claimFunds(uint256 _poolId) external {
        Pool storage pool = pools[_poolId];

        require(pool.id != 0, "Pool does not exist");
        require(msg.sender == pool.creator, "Only creator can claim funds");
        require(!pool.isClosed, "Already closed");
        require(
            block.timestamp > pool.deadline || pool.TotalInvested >= pool.target,
            "Not ended yet or goal not met"
        );
        require(pool.TotalInvested >= pool.target, "Goal not met");

        uint256 amount = pool.TotalInvested;
        pool.isClosed = true;
        pool.TotalInvested = 0;

        hasActivePool[pool.creator] = false;

        (bool ok, ) = payable(pool.creator).call{value: amount}("");
        require(ok, "Transfer failed");

        emit FundsClaimed(_poolId, pool.creator, amount);
    }

  
    function checkUpkeep(bytes calldata)
        external
        view
        override
        returns (bool upkeepNeeded, bytes memory performData)
    {
        for (uint256 i = 1; i <= PoolCount; i++) {
            Pool storage pool = pools[i];

            if (
                pool.id != 0 &&
                block.timestamp > pool.deadline &&
                pool.TotalInvested < pool.target &&
                !pool.isClosed &&
                !refundProcessed[i] &&
                poolInvestors[i].length > 0
            ) {
                return (true, abi.encode(i));
            }
        }
        return (false, bytes(""));
    }

    function performUpkeep(bytes calldata performData) external override {
        uint256 poolId = abi.decode(performData, (uint256));
        processRefunds(poolId);
    }

    function processRefunds(uint256 _poolId) internal {
        Pool storage pool = pools[_poolId];

        require(block.timestamp > pool.deadline, "Pool not ended");
        require(pool.TotalInvested < pool.target, "Goal was met");
        require(!refundProcessed[_poolId], "Refunds already processed");

        refundProcessed[_poolId] = true;
        pool.isClosed = true;
        hasActivePool[pool.creator] = false;

        address[] memory investors = poolInvestors[_poolId];

        for (uint256 i = 0; i < investors.length; i++) {
            address investor = investors[i];
            uint256 amount = investments[_poolId][investor];

            if (amount > 0) {
                investments[_poolId][investor] = 0;
                (bool success, ) = payable(investor).call{value: amount}("");
                require(success, "Refund transfer failed");
                emit Refunded(_poolId, investor, amount);
            }
        }

      
    }

 
    function claimRefund(uint256 _poolId) external {
        Pool storage pool = pools[_poolId];

        require(pool.id != 0, "Pool does not exist");
        require(block.timestamp > pool.deadline, "Pool not ended");
        require(pool.TotalInvested < pool.target, "Goal was met");

        uint256 amount = investments[_poolId][msg.sender];
        require(amount > 0, "No investment to refund");

      
        investments[_poolId][msg.sender] = 0;

        pool.TotalInvested -= amount;


        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Refund failed");

        emit Refunded(_poolId, msg.sender, amount);

        if (!pool.isClosed && pool.TotalInvested == 0) {
            pool.isClosed = true;
            hasActivePool[pool.creator] = false;
        }
    }

   
    function getPoolInvestors(uint256 _poolId) public view returns (address[] memory) {
        return poolInvestors[_poolId];
    }

    function getInvestorCount(uint256 _poolId) public view returns (uint256) {
        return poolInvestors[_poolId].length;
    }
}
